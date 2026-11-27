"""Authenticated work surfaces over the same tasks, analyses and executions."""
import re
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from itertools import islice
from typing import Literal

import httpx
from fastapi import Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import create_engine, func, or_, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.db import get_db
from app.deadlines import deadline_evidence
from app.models import Analysis, Execution, ItemReview, Job, StudentProfile, Task, WorkerStatus, now


def real_tasks():
    provenance = Analysis.result["provenance"].as_string()
    fixture_result = select(Analysis.task_id).where(
        Analysis.task_id == Task.id, provenance.like("fixture:%")
    ).correlate(Task).exists()
    return [Task.payload["fixture"].as_boolean().is_(False), ~fixture_result]


class Profile(BaseModel):
    display_name: str = Field(min_length=1, max_length=100)


class ReviewPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    is_read: bool | None = None
    important: bool | None = None
    archived: bool | None = None
    work_done: bool | None = None
    confirmed_deadline: date | None = None


class Evidence(BaseModel):
    date: date
    literal: str
    offset: int
    kind: Literal["deadline", "extension"]


class Entry(BaseModel):
    id: str
    title: str
    source: str
    sender: str
    state: str
    agent: str
    received_at: datetime
    analysis_at: datetime | None
    summary: str | None
    suggested_action: str | None
    provenance: str | None
    priority: str | None
    original_url: str | None
    is_read: bool
    important: bool
    archived: bool
    work_done: bool
    confirmed_deadline: date | None
    ai_deadline: str | None
    proposed: date | None
    needs_review: bool
    evidence: list[Evidence]


class EntryPage(BaseModel):
    items: list[Entry]
    next_offset: int | None


class Overview(BaseModel):
    attention: list[Entry]
    deadlines: list[Entry]
    suggested_deadlines: list[Entry]
    recent_ai: list[Entry]


class Integrations(BaseModel):
    ai_configured: bool
    ai_last_success: datetime | None
    n8n: Literal["ready", "unreachable", "unobserved"]
    gmail_last_import: datetime | None
    announcement_last_import: datetime | None
    gmail_oauth_configured: bool | None
    gmail_polling: bool | None
    gmail_workflow: str | None
    worker_seen_at: datetime | None
    worker: Literal["observed", "stale", "unobserved"]
    failed_jobs: int
    retrying_jobs: int


def entries(owner):
    return (select(Task, Execution, Analysis, ItemReview)
            .join(Execution, Task.execution_id == Execution.id)
            .outerjoin(Analysis, Analysis.task_id == Task.id)
            .outerjoin(ItemReview, ItemReview.task_id == Task.id)
            # Legacy briefings do not persist references to each underlying item.
            .where(Task.owner_id == owner, Task.source != "briefing", *real_tasks()))


def entry(row):
    task, execution, analysis, review = row
    result = analysis.result if analysis else {}
    original = None
    if task.source == "gmail" and re.fullmatch(r"[a-fA-F0-9]{8,64}", execution.external_id):
        original = f"https://mail.google.com/mail/u/0/#all/{execution.external_id}"
    extracted = deadline_evidence(task.payload.get("text", ""), task.title)
    return {
        "id": task.id, "title": task.title, "source": task.source,
        "sender": task.payload.get("sender", ""), "state": task.state, "agent": task.agent,
        "received_at": task.created_at, "analysis_at": analysis.created_at if analysis else None,
        "summary": result.get("summary"), "suggested_action": result.get("suggested_action"),
        "provenance": result.get("provenance"), "priority": result.get("priority"),
        "original_url": original, "ai_deadline": result.get("deadline"),
        "is_read": bool(review and review.is_read), "important": bool(review and review.important),
        "archived": bool(review and review.archived), "work_done": bool(review and review.work_done),
        "confirmed_deadline": review.confirmed_deadline if review else None, **extracted,
    }


@lru_cache
def n8n_db(database_url):
    return create_engine(make_url(database_url).set(database="n8n"), pool_pre_ping=True,
                         connect_args={"connect_timeout": 2, "options": "-c statement_timeout=2000"})


def n8n_status():
    config = settings()
    if not config.n8n_status_enabled:
        return "unobserved", None, None, None
    try:
        response = httpx.get("http://n8n:5678/healthz/readiness", timeout=2)
        readiness = "ready" if response.is_success else "unreachable"
    except httpx.HTTPError:
        readiness = "unreachable"
    try:
        with n8n_db(config.database_url).connect() as connection:
            row = connection.execute(text("SELECT * FROM public.campusflow_gmail_status")).one()
    except SQLAlchemyError:
        return readiness, None, None, None
    return readiness, row.oauth_configured, None if row.publication_unknown else row.polling, row.last_run_status


def register_today(router, student):
    @router.get("/focus/profile", response_model=Profile)
    def profile(owner=Depends(student), db=Depends(get_db)):
        return db.get(StudentProfile, owner) or {"display_name": "Nam Việt"}

    @router.put("/focus/profile", response_model=Profile)
    def save_profile(body: Profile, owner=Depends(student), db=Depends(get_db)):
        name = " ".join(body.display_name.split())
        if not name:
            raise HTTPException(422, "Nhập tên hiển thị")
        db.merge(StudentProfile(owner_id=owner, display_name=name))
        db.commit()
        return {"display_name": name}

    @router.get("/focus/items", response_model=EntryPage)
    def list_items(
        source: Literal["gmail", "announcement", "all"] = "all",
        scope: Literal["inbox", "unread", "important", "archive", "all", "calendar"] = "all",
        q: str = Query(default="", max_length=200),
        offset: int = Query(default=0, ge=0),
        owner=Depends(student), db=Depends(get_db),
    ):
        query = entries(owner)
        if source != "all":
            query = query.where(Task.source == source)
        if scope in {"inbox", "unread", "important"}:
            query = query.where(ItemReview.archived.is_not(True))
        if scope == "unread":
            query = query.where(ItemReview.is_read.is_not(True))
        if scope == "important":
            query = query.where(ItemReview.important.is_(True))
        if scope == "archive":
            query = query.where(ItemReview.archived.is_(True))
        if q.strip():
            query = query.where(or_(Task.title.icontains(q.strip(), autoescape=True),
                                    Task.payload["sender"].as_string().icontains(q.strip(), autoescape=True)))
        query = query.order_by(Task.created_at.desc(), Task.id)
        if scope == "calendar":
            matches = (item for row in db.execute(query).yield_per(50) if
                       (item := entry(row))["evidence"] or item["confirmed_deadline"])
            items = list(islice(matches, offset, offset + 21))
        else:
            items = [entry(row) for row in db.execute(query.offset(offset).limit(21))]
        return {"items": items[:20], "next_offset": offset + 20 if len(items) > 20 else None}

    @router.get("/focus/items/{task_id}", response_model=Entry)
    def get_item(task_id: str, owner=Depends(student), db=Depends(get_db)):
        row = db.execute(entries(owner).where(Task.id == task_id)).one_or_none()
        if not row:
            raise HTTPException(404, "Không tìm thấy mục")
        return entry(row)

    @router.patch("/focus/items/{task_id}", response_model=Entry)
    def update_item(task_id: str, body: ReviewPatch, owner=Depends(student), db=Depends(get_db)):
        row = db.execute(entries(owner).where(Task.id == task_id).with_for_update(of=Task)).one_or_none()
        if not row:
            raise HTTPException(404, "Không tìm thấy mục")
        item = entry(row)
        values = body.model_dump(exclude_unset=True)
        chosen = values.get("confirmed_deadline")
        if chosen and chosen.isoformat() not in {e["date"] for e in item["evidence"]}:
            raise HTTPException(422, "Chọn ngày có bằng chứng từ nguồn")
        review = row[3]
        if not review:
            review = ItemReview(task_id=task_id)
            db.add(review)
        for key, value in values.items():
            if value is not None or key == "confirmed_deadline":
                setattr(review, key, value)
        db.commit()
        return entry(db.execute(entries(owner).where(Task.id == task_id)).one())

    @router.get("/focus/overview", response_model=Overview)
    def overview(owner=Depends(student), db=Depends(get_db)):
        query = entries(owner)
        attention = query.where(ItemReview.archived.is_not(True), ItemReview.work_done.is_not(True),
                                or_(ItemReview.important.is_(True), Task.state == "awaiting_approval",
                                    (Task.source == "gmail") & ItemReview.is_read.is_not(True)))
        deadlines = query.where(ItemReview.work_done.is_not(True), ItemReview.confirmed_deadline.is_not(None))
        suggestions = query.where(ItemReview.work_done.is_not(True), ItemReview.confirmed_deadline.is_(None),
                                  ItemReview.archived.is_not(True)).order_by(Task.created_at.desc()).limit(100)
        return {
            "attention": [entry(row) for row in db.execute(attention.order_by(Task.created_at.desc()).limit(6))],
            "deadlines": [entry(row) for row in db.execute(deadlines.order_by(ItemReview.confirmed_deadline).limit(6))],
            "suggested_deadlines": list(islice((item for row in db.execute(suggestions)
                                                if (item := entry(row))["evidence"]), 3)),
            "recent_ai": [entry(row) for row in db.execute(query.where(Analysis.task_id.is_not(None))
                                                         .order_by(Analysis.created_at.desc()).limit(6))],
        }

    @router.get("/focus/integrations", response_model=Integrations)
    def integrations(owner=Depends(student), db=Depends(get_db)):
        n8n, oauth, polling, workflow = n8n_status()
        query = select(Task).where(Task.owner_id == owner, *real_tasks())
        last_ai = db.scalar(select(func.max(Analysis.created_at)).join(Task).where(
            Task.owner_id == owner, *real_tasks(), Analysis.result["provenance"].as_string().like("openai:%")))
        status = db.get(WorkerStatus, "main")
        seen = status.seen_at if status else None
        if seen and not seen.tzinfo:
            seen = seen.replace(tzinfo=timezone.utc)
        jobs = select(func.count()).select_from(Job).where(Job.task_id.in_(query.with_only_columns(Task.id)))
        imports = query.with_only_columns(func.max(Task.created_at))
        return {
            "ai_configured": settings().ai_mode == "live" and bool(settings().openai_api_key),
            "ai_last_success": last_ai, "n8n": n8n, "gmail_oauth_configured": oauth, "gmail_polling": polling,
            "gmail_workflow": workflow,
            "gmail_last_import": db.scalar(imports.where(Task.source == "gmail")),
            "announcement_last_import": db.scalar(imports.where(Task.source == "announcement")),
            "worker_seen_at": seen,
            "worker": ("observed" if seen >= now() - timedelta(seconds=120) else "stale") if seen else "unobserved",
            "failed_jobs": db.scalar(jobs.where(Job.status == "failed")),
            "retrying_jobs": db.scalar(jobs.where(Job.status == "pending", Job.attempts > 0)),
        }
