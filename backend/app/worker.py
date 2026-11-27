"""Durable DB queue with bounded retries, expiring leases and fenced result commits."""
import logging
import signal
import time
from datetime import timedelta

from sqlalchemy import and_, or_, select

from app.agents import graph
from app.config import settings
from app.db import SessionLocal
from app.models import Analysis, Job, Task, WorkerStatus, now, uid
from app.service import transition

log = logging.getLogger(__name__)


def claim():
    config = settings()
    with SessionLocal.begin() as db:
        job = db.scalar(select(Job).where(or_(
            and_(Job.status == "pending", Job.available_at <= now()),
            and_(Job.status == "running", Job.lease_until < now()),
        )).order_by(Job.available_at).with_for_update(skip_locked=True).limit(1))
        if not job:
            return None
        task = db.get(Task, job.task_id)
        if job.attempts >= config.max_attempts:
            job.status = "failed"
            job.last_error = "RetryBudgetExceeded"
            transition(db, task, "failed")
            return None
        job.attempts += 1
        job.status = "running"
        job.lease_token = uid()
        job.lease_until = now() + timedelta(seconds=config.lease_seconds)
        transition(db, task, "running")
        return job.id, job.lease_token, task.payload


def finish(job_id, token, result=None, error=None):
    with SessionLocal.begin() as db:
        job = db.scalar(select(Job).where(Job.id == job_id).with_for_update())
        # A stale worker cannot overwrite the new lease holder's result.
        if job.status != "running" or job.lease_token != token:
            return False
        task = db.get(Task, job.task_id)
        if error:
            job.last_error = type(error).__name__  # no message bodies, API keys or provider response logs
            if job.attempts >= settings().max_attempts:
                job.status = "failed"
                transition(db, task, "failed")
            else:
                job.status = "pending"
                job.available_at = now() + timedelta(seconds=2 ** job.attempts)
                transition(db, task, "queued")
        else:
            db.add(Analysis(task_id=task.id, result={
                **result["finding"], "agent": result["route"], "provenance": result["provenance"],
            }))
            job.status = "done"
            transition(db, task, "awaiting_approval")
        job.lease_until = None
        job.lease_token = None
        return True


def run_once():
    claimed = claim()
    if not claimed:
        return False
    job_id, token, payload = claimed
    try:
        result = graph.invoke({"envelope": payload})
    except Exception as error:
        finish(job_id, token, error=error)
    else:
        finish(job_id, token, result=result)
    return True


def main():
    logging.basicConfig(level=logging.INFO)
    stopping = False

    def stop(*_):
        nonlocal stopping
        stopping = True

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    next_observation = 0
    while not stopping:
        try:
            if time.monotonic() >= next_observation:
                with SessionLocal.begin() as db:
                    db.merge(WorkerStatus(id="main", seen_at=now(), state="polling"))
                next_observation = time.monotonic() + 10
            if not run_once():
                time.sleep(1)
        except Exception:
            log.error("Worker database operation failed; lease recovery will retry")
            time.sleep(2)


if __name__ == "__main__":
    main()
