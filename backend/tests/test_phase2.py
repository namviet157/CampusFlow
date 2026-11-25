from datetime import timedelta

from app import worker
from app.contracts import Ingestion
from app.models import Job, Task


def create(client, title="Check academic email today", client_id="req-1"):
    response = client.post("/api/v1/tasks", json={"title": title, "client_id": client_id})
    assert response.status_code == 202, response.text
    return response.json()


def test_v1_auth_and_task_lifecycle(signed_in):
    client = signed_in
    assert client.get("/api/v1/me").json()["owner_id"] == "student"
    created = create(client)
    task_id = created["task_id"]
    assert created["duplicate"] is False

    tasks = client.get("/api/v1/tasks").json()
    assert tasks[0]["id"] == task_id
    assert tasks[0]["agent"] == "mail"
    assert tasks[0]["state"] == "queued"

    detail = client.get(f"/api/v1/tasks/{task_id}").json()
    assert detail["job"]["status"] == "pending"
    assert [item["state"] for item in detail["history"]] == ["queued"]

    assert worker.run_once()
    detail = client.get(f"/api/v1/tasks/{task_id}").json()
    assert detail["state"] == "awaiting_approval"
    assert detail["analysis"]["provenance"] == "fixture:deterministic-v1"
    assert detail["analysis"]["agent"] == "mail"
    assert [item["state"] for item in detail["history"]] == [
        "queued",
        "running",
        "awaiting_approval",
    ]

    approved = client.post(f"/api/v1/tasks/{task_id}/decision", json={"decision": "approve"})
    assert approved.status_code == 200
    assert approved.json()["state"] == "completed"
    assert client.get("/api/tasks").json()[0]["id"] == task_id


def test_idempotent_workspace_create_and_conflict(signed_in):
    client = signed_in
    first = create(client, client_id="same-request")
    second = create(client, client_id="same-request")
    assert second["duplicate"] is True
    assert second["task_id"] == first["task_id"]
    conflict = client.post(
        "/api/v1/tasks", json={"title": "Different content", "client_id": "same-request"}
    )
    assert conflict.status_code == 409


def test_task_cancel_and_retry(signed_in, database):
    client = signed_in
    cancelled = create(client, "Cancel this task", "cancel-1")
    response = client.post(f"/api/v1/tasks/{cancelled['task_id']}/cancel")
    assert response.status_code == 200
    assert response.json()["state"] == "cancelled"
    assert worker.claim() is None

    retried = create(client, "Retry this task", "retry-1")
    with database.begin() as db:
        task = db.get(Task, retried["task_id"])
        task.state = "failed"
        job = db.query(Job).filter(Job.task_id == task.id).one()
        job.status = "failed"
        job.attempts = 3
        job.last_error = "TimeoutError"

    response = client.post(f"/api/v1/tasks/{retried['task_id']}/retry")
    assert response.status_code == 200
    assert response.json()["state"] == "queued"
    detail = client.get(f"/api/v1/tasks/{retried['task_id']}").json()
    assert detail["job"]["status"] == "pending"
    assert detail["job"]["attempts"] == 0
    assert worker.run_once()
    assert client.get(f"/api/v1/tasks/{retried['task_id']}").json()["state"] == "awaiting_approval"


def test_workspace_deadline_comes_only_from_explicit_text(signed_in):
    client = signed_in
    created = create(client, "Field journal due 2026-12-01", "date-1")
    assert worker.run_once()
    detail = client.get(f"/api/v1/tasks/{created['task_id']}").json()
    assert detail["analysis"]["deadline"] == "2026-12-01"


def test_v1_requires_session_and_reports_agents(client):
    assert client.get("/api/v1/tasks").status_code == 401
    assert client.get("/api/v1/me").status_code == 401
    from app.config import settings

    client.headers.update({"X-CampusFlow": "1"})
    client.post("/api/login", json={"password": settings().student_password})
    agents = client.get("/api/v1/agents").json()
    assert {agent["id"] for agent in agents} == {"supervisor", "mail", "academic"}


def test_events_are_persisted_for_reconciliation(signed_in):
    client = signed_in
    task_id = create(client, "Reconcile me", "events-1")["task_id"]
    worker.run_once()
    from app import main

    token = client.cookies.get("campus_session")
    rows = main.read_events(token, 0)
    assert [data["state"] for _, _, row_task, data in rows if row_task == task_id] == [
        "queued",
        "running",
        "awaiting_approval",
    ]
    assert client.get("/api/v1/events", headers={"Last-Event-ID": "garbage"}).status_code == 400


def test_internal_ingestion_still_uses_fixture_contract(signed_in, mail, internal_headers):
    client = signed_in
    response = client.post("/internal/v1/ingestions", json=mail, headers=internal_headers)
    assert response.status_code == 202
    assert response.json()["state"] == "queued"
    mail["fixture"] = False
    mail["external_id"] = "live-1"
    assert (
        client.post("/internal/v1/ingestions", json=mail, headers=internal_headers).status_code
        == 409
    )
