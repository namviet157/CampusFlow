import asyncio
import hashlib
import json
import secrets
from datetime import timedelta, timezone
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Cookie, Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.responses import StreamingResponse
from sqlalchemy import select, text

from app.config import settings
from app.contracts import (
    AgentView,
    AnalysisView,
    AuthView,
    CreateTask,
    Decision,
    HistoryItem,
    IngestResult,
    Ingestion,
    Login,
    TaskDetailView,
    TaskView,
    WorkspaceIngestion,
)
from app.db import SessionLocal, get_db
from app.models import Analysis, Approval, Event, Execution, Job, Session, Task, now
from app.service import ingest, route_agent, transition
from app.today import register_today, real_tasks

app = FastAPI(title="CampusFlow internal and student API", version="0.2.0")
api = APIRouter()


@app.middleware("http")
async def security(request: Request, call_next):
    if request.method in {"POST", "PUT", "PATCH", "DELETE"} and not request.url.path.startswith("/internal/"):
        origin = request.headers.get("origin")
        if request.headers.get("x-campusflow") != "1" or (origin is not None and origin not in settings().origin_set()):
            return Response("Forbidden origin or missing CSRF header", status_code=403)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


def internal(authorization: Annotated[str | None, Header()] = None):
    expected = f"Bearer {settings().internal_api_token}"
    if not authorization or not secrets.compare_digest(authorization, expected):
        raise HTTPException(401, "Internal authentication required")


def session_owner(token, db):
    if not token:
        raise HTTPException(401, "Sign in required")
    session = db.get(Session, hashlib.sha256(token.encode()).hexdigest())
    if not session:
        raise HTTPException(401, "Session expired")
    expiry = session.expires_at
    if (expiry if expiry.tzinfo else expiry.replace(tzinfo=timezone.utc)) <= now():
        raise HTTPException(401, "Session expired")
    return session.owner_id


def student(campus_session: Annotated[str | None, Cookie()] = None):
    # Do not hold a connection for the lifetime of an SSE stream.
    with SessionLocal() as db:
        return session_owner(campus_session, db)


def task_view(db, task) -> dict:
    analysis = db.get(Analysis, task.id)
    job = db.scalar(select(Job).where(Job.task_id == task.id))
    return {
        "id": task.id,
        "title": task.title,
        "source": task.source,
        "state": task.state,
        "agent": task.agent,
        "created_at": task.created_at.isoformat(),
        "updated_at": task.updated_at.isoformat(),
        "analysis": AnalysisView(**analysis.result).model_dump() if analysis else None,
        "job": (
            {
                "status": job.status,
                "attempts": job.attempts,
                "last_error": job.last_error,
            }
            if job
            else None
        ),
    }


def task_history(db, task_id) -> list[dict]:
    events = db.scalars(select(Event).where(Event.task_id == task_id).order_by(Event.id)).all()
    return [
        {
            "id": event.id,
            "type": event.type,
            "state": event.data.get("state"),
            "created_at": event.created_at.isoformat(),
        }
        for event in events
    ]


def task_detail(db, task) -> dict:
    return {
        **task_view(db, task),
        "history": task_history(db, task.id),
    }


def owned_task(db, task_id: str, owner: str, *, lock: bool = False):
    query = select(Task).where(Task.id == task_id, Task.owner_id == owner)
    if not settings().fixtures_allowed:
        query = query.where(*real_tasks())
    if lock:
        query = query.with_for_update()
    task = db.scalar(query)
    if not task:
        raise HTTPException(404, "Task not found")
    return task


@api.post("/login", response_model=AuthView)
def login(body: Login, response: Response, db=Depends(get_db)):
    if not secrets.compare_digest(body.password.encode(), settings().student_password.encode()):
        raise HTTPException(401, "Invalid password")
    token = secrets.token_urlsafe(40)
    db.add(
        Session(
            token_hash=hashlib.sha256(token.encode()).hexdigest(),
            owner_id="student",
            expires_at=now() + timedelta(hours=settings().session_hours),
        )
    )
    db.commit()
    response.set_cookie(
        "campus_session",
        token,
        httponly=True,
        samesite="strict",
        secure=settings().public_origin.startswith("https:"),
        max_age=settings().session_hours * 3600,
        path="/",
    )
    return {"owner_id": "student", "ai_mode": settings().ai_mode}


@api.post("/logout")
def logout(
    response: Response,
    campus_session: Annotated[str | None, Cookie()] = None,
    owner=Depends(student),
    db=Depends(get_db),
):
    session = db.get(Session, hashlib.sha256(campus_session.encode()).hexdigest())
    if session:
        db.delete(session)
        db.commit()
    response.delete_cookie("campus_session", path="/")
    return {"logged_out": True}


@api.get("/me", response_model=AuthView)
def me(owner=Depends(student)):
    return {"owner_id": owner, "ai_mode": settings().ai_mode}


@api.get("/agents", response_model=list[AgentView])
def agents(owner=Depends(student)):
    return [
        {"id": "supervisor", "name": "Flow", "role": "Điều phối viên", "enabled": True},
        {"id": "mail", "name": "Milo", "role": "Trợ lý hộp thư", "enabled": True},
        {"id": "academic", "name": "Nova", "role": "Trợ lý học vụ", "enabled": True},
    ]


@api.post("/demo", status_code=202, response_model=IngestResult)
def demo(owner=Depends(student), db=Depends(get_db)):
    if not settings().fixtures_allowed:
        raise HTTPException(409, "Demo requires an isolated fixture environment")
    return ingest(
        db,
        WorkspaceIngestion(
            schema_version=1,
            workflow_id="WF-05",
            external_id="fixture-mail-001",
            n8n_execution_id="dashboard-fixture",
            source="workspace",
            fixture=True,
            subject="Biology assignment: field journal",
            sender="lecturer@example.invalid",
            text="Submit your field journal by 2026-11-20. Review the assignment rubric before submission.",
        ),
        owner_id=owner,
    )


@api.get("/tasks", response_model=list[TaskView])
def tasks(owner=Depends(student), db=Depends(get_db)):
    query = select(Task).where(Task.owner_id == owner)
    if not settings().fixtures_allowed:
        query = query.where(*real_tasks())
    rows = db.scalars(
        query.order_by(Task.created_at.desc()).limit(200)
    ).all()
    return [task_view(db, row) for row in rows]


@api.post("/tasks", status_code=202, response_model=IngestResult)
def create_task(body: CreateTask, owner=Depends(student), db=Depends(get_db)):
    title = body.title.strip()
    if not title:
        raise HTTPException(422, "Title is required")
    client_id = body.client_id or str(uuid4())
    payload = WorkspaceIngestion(
        schema_version=1,
        workflow_id="WF-05",
        external_id=f"manual:{owner}:{client_id}"[:255],
        n8n_execution_id=f"api-{client_id}"[:100],
        source="workspace",
        fixture=settings().ai_mode == "fixture",
        subject=title,
        sender="student",
        text=title,
    )
    return ingest(db, payload, agent=route_agent("workspace", title), owner_id=owner)


@api.get("/tasks/{task_id}", response_model=TaskDetailView)
def task_detail_route(task_id: str, owner=Depends(student), db=Depends(get_db)):
    return task_detail(db, owned_task(db, task_id, owner))


@api.get("/tasks/{task_id}/history", response_model=list[HistoryItem])
def task_history_route(task_id: str, owner=Depends(student), db=Depends(get_db)):
    task = owned_task(db, task_id, owner)
    return task_history(db, task.id)


@api.post("/tasks/{task_id}/decision", response_model=TaskView)
def decide(task_id: str, body: Decision, owner=Depends(student), db=Depends(get_db)):
    task = owned_task(db, task_id, owner, lock=True)
    previous = db.get(Approval, task.id)
    if previous:
        if previous.decision != body.decision:
            raise HTTPException(409, "Decision already recorded")
        return task_view(db, task)
    if task.state != "awaiting_approval":
        raise HTTPException(409, "Task is not awaiting approval")
    db.add(Approval(task_id=task.id, decision=body.decision, actor_id=owner))
    transition(db, task, "completed" if body.decision == "approve" else "rejected")
    db.commit()
    return task_view(db, task)


@api.post("/tasks/{task_id}/cancel", response_model=TaskView)
def cancel(task_id: str, owner=Depends(student), db=Depends(get_db)):
    task = owned_task(db, task_id, owner, lock=True)
    if task.state in {"completed", "failed", "rejected", "cancelled"}:
        raise HTTPException(409, "Task is already final")
    job = db.scalar(select(Job).where(Job.task_id == task.id).with_for_update())
    if job and job.status not in {"done", "failed", "cancelled"}:
        job.status = "cancelled"
        job.lease_until = None
        job.lease_token = None
    transition(db, task, "cancelled")
    db.commit()
    return task_view(db, task)


@api.post("/tasks/{task_id}/retry", response_model=TaskView)
def retry(task_id: str, owner=Depends(student), db=Depends(get_db)):
    task = owned_task(db, task_id, owner, lock=True)
    if task.state != "failed":
        raise HTTPException(409, "Only failed tasks can be retried")
    job = db.scalar(select(Job).where(Job.task_id == task.id).with_for_update())
    if not job:
        raise HTTPException(409, "Task has no queued job")
    job.status = "pending"
    job.attempts = 0
    job.available_at = now()
    job.lease_until = None
    job.lease_token = None
    job.last_error = None
    transition(db, task, "queued")
    db.commit()
    return task_view(db, task)


def read_events(token, cursor):
    with SessionLocal() as db:
        owner = session_owner(token, db)
        query = select(Event).where(Event.owner_id == owner, Event.id > cursor)
        if not settings().fixtures_allowed:
            query = query.join(Task, Event.task_id == Task.id).where(*real_tasks())
        events = db.scalars(query.order_by(Event.id).limit(100)).all()
        return [(event.id, event.type, event.task_id, event.data) for event in events]


@api.get("/events")
async def events(
    request: Request,
    owner=Depends(student),
    campus_session: Annotated[str | None, Cookie()] = None,
    last_event_id: Annotated[str | None, Header()] = None,
):
    try:
        cursor = max(0, int(last_event_id or "0"))
        if cursor > 9223372036854775807:
            raise ValueError("Cursor out of range")
    except ValueError:
        raise HTTPException(400, "Invalid Last-Event-ID")

    async def stream():
        nonlocal cursor
        while not await request.is_disconnected():
            try:
                rows = await asyncio.to_thread(read_events, campus_session, cursor)
            except HTTPException:
                yield "event: session_expired\ndata: {}\n\n"
                return
            for event_id, kind, task_id, data in rows:
                cursor = event_id
                yield (
                    f"id: {event_id}\nevent: task\n"
                    f"data: {json.dumps({'type': kind, 'task_id': task_id, **data})}\n\n"
                )
            if not rows:
                yield ": heartbeat\n\n"
                await asyncio.sleep(1)

    return StreamingResponse(
        stream(),
        media_type="text/event-stream",
        headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"},
    )


@app.get("/health")
def health(db=Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "ai_mode": settings().ai_mode}


@app.post("/internal/v1/ingestions", status_code=202, response_model=IngestResult, dependencies=[Depends(internal)])
def ingestion(body: Ingestion, db=Depends(get_db)):
    return ingest(db, body)


@app.get("/internal/v1/briefing-context", dependencies=[Depends(internal)])
def briefing_context(db=Depends(get_db)):
    day = now().date().isoformat()
    external_id = f"daily:{day}"
    previous = db.scalar(
        select(Task)
        .join(Execution, Task.execution_id == Execution.id)
        .where(Execution.workflow_id == "WF-04", Execution.external_id == external_id)
    )
    if previous:
        return {
            "text": previous.payload["text"],
            "fixture": previous.payload["fixture"],
            "external_id": external_id,
            "day": day,
        }
    tasks = db.scalars(
        select(Task)
        .where(Task.owner_id == "student", Task.state == "awaiting_approval", Task.source != "briefing",
               *([] if settings().fixtures_allowed else real_tasks()))
        .order_by(Task.created_at.desc())
        .limit(30)
    ).all()
    return {
        "text": "Pending review: " + ("; ".join(task.title for task in tasks) or "No pending items"),
        "fixture": settings().ai_mode == "fixture",
        "external_id": external_id,
        "day": day,
    }


register_today(api, student)
app.include_router(api, prefix="/api")
app.include_router(api, prefix="/api/v1")
