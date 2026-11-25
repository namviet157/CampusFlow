from datetime import timedelta

from sqlalchemy import select

from app import worker
from app.models import Analysis, Job, Task, now


def enqueue(client):
    return client.post("/api/demo", json={}).json()["task_id"]


def test_crash_recovery_and_fencing(signed_in, database):
    task_id = enqueue(signed_in)
    first = worker.claim()
    with database.begin() as db:
        db.get(Job, first[0]).lease_until = now() - timedelta(seconds=1)
    second = worker.claim()
    result = worker.graph.invoke({"envelope": second[2]})
    assert not worker.finish(first[0], first[1], result=result)
    assert worker.finish(second[0], second[1], result=result)
    assert not worker.finish(second[0], second[1], result=result)
    with database() as db:
        assert db.get(Task, task_id).state == "awaiting_approval"
        assert db.get(Analysis, task_id)


def test_bounded_retries(signed_in, database):
    task_id = enqueue(signed_in)
    for attempt in range(3):
        claim = worker.claim()
        assert claim is not None
        worker.finish(claim[0], claim[1], error=TimeoutError("private payload not stored"))
        with database.begin() as db:
            job = db.get(Job, claim[0])
            assert job.last_error == "TimeoutError"
            job.available_at = now() - timedelta(seconds=1)
            assert job.status == ("failed" if attempt == 2 else "pending")
    assert worker.claim() is None
    with database() as db:
        assert db.get(Task, task_id).state == "failed"


def test_expired_last_lease_exhausts_budget(signed_in, database):
    task_id = enqueue(signed_in)
    with database.begin() as db:
        job = db.scalar(select(Job).where(Job.task_id == task_id))
        job.status = "running"
        job.attempts = 3
        job.lease_until = now() - timedelta(seconds=1)
    assert worker.claim() is None
    with database() as db:
        assert db.get(Task, task_id).state == "failed"
