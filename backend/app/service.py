import hashlib
import json

from fastapi import HTTPException
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.contracts import Ingestion
from app.models import Event, Execution, Job, Task, Workflow, now


def route_agent(source: str, title: str = "") -> str:
    if source == "announcement":
        return "academic"
    if source == "briefing":
        return "supervisor"
    if source == "gmail":
        return "mail"
    text = title.lower()
    if any(word in text for word in ("email", "mail", "hộp thư", "hộp thư")):
        return "mail"
    if any(word in text for word in ("thông báo", "học vụ", "khoa", "deadline", "lịch")):
        return "academic"
    return "supervisor"


def emit(db, task: Task):
    # Serialize event allocation through commit: sequence IDs alone are not commit-ordered.
    if db.bind.dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(78214501)"))
    db.add(Event(owner_id=task.owner_id, task_id=task.id, type="task.state_changed",
                 data={"state": task.state}))


def transition(db, task, state):
    task.state = state
    task.updated_at = now()
    emit(db, task)


def ingest(db, payload: Ingestion, agent: str | None = None, owner_id: str = "student"):
    workflow = db.get(Workflow, payload.workflow_id)
    if not workflow or not workflow.enabled or workflow.source != payload.source:
        raise HTTPException(422, "Workflow disabled or source mismatch")
    if settings().ai_mode == "fixture" and not payload.fixture:
        raise HTTPException(409, "Live ingestion disabled in fixture mode")
    if payload.fixture and not settings().fixtures_allowed:
        raise HTTPException(409, "Fixtures require a separate test environment")
    # n8n execution IDs change on retries; source identity and semantic payload do not.
    semantic = payload.model_dump(exclude={"n8n_execution_id"})
    digest = hashlib.sha256(json.dumps(semantic, sort_keys=True).encode()).hexdigest()

    def existing():
        execution = db.scalar(select(Execution).where(
            Execution.workflow_id == payload.workflow_id, Execution.external_id == payload.external_id))
        if execution:
            if execution.payload_hash != digest:
                raise HTTPException(409, "Idempotency key reused with different content")
            task = db.scalar(select(Task).where(Task.execution_id == execution.id))
            return {"task_id": task.id, "state": task.state, "duplicate": True}

    duplicate = existing()
    if duplicate:
        return duplicate
    try:
        execution = Execution(workflow_id=payload.workflow_id, external_id=payload.external_id,
                              n8n_execution_id=payload.n8n_execution_id, payload_hash=digest)
        db.add(execution)
        db.flush()
        task = Task(execution_id=execution.id, owner_id=owner_id, title=payload.subject,
                    source=payload.source, agent=agent or route_agent(payload.source, payload.subject),
                    payload=payload.model_dump())
        db.add(task)
        db.flush()
        db.add(Job(task_id=task.id))
        emit(db, task)
        db.commit()
        return {"task_id": task.id, "state": task.state, "duplicate": False}
    except IntegrityError:
        db.rollback()
        duplicate = existing()
        if duplicate:
            return duplicate
        raise
