from datetime import timedelta

from sqlalchemy import func, select

from app import main, worker
from app.models import Analysis, Event, Execution, Job, Session, Task, now


def test_security_boundaries(client, mail):
    assert client.post("/internal/v1/ingestions", json=mail).status_code == 401
    assert client.get("/api/tasks").status_code == 401
    assert client.get("/api/events").status_code == 401
    assert client.post("/api/login", json={"password": "wrong"}).status_code == 403
    assert client.post("/api/login", json={"password": "wrong"}, headers={"X-CampusFlow": "1"}).status_code == 401
    assert client.post("/api/demo", headers={"X-CampusFlow": "1", "Origin": "https://evil.invalid"}).status_code == 403


def test_vertical_slice_and_idempotency(signed_in, database, mail, internal_headers):
    client = signed_in
    accepted = client.post("/internal/v1/ingestions", json=mail, headers=internal_headers)
    assert accepted.status_code == 202
    task_id = accepted.json()["task_id"]
    assert accepted.json()["state"] == "queued"
    assert client.get("/api/tasks").json()[0]["analysis"] is None
    assert worker.run_once()
    task = client.get("/api/tasks").json()[0]
    assert task["state"] == "awaiting_approval"
    assert task["analysis"]["provenance"].startswith("fixture:")
    mail["n8n_execution_id"] = "retry-execution"
    duplicate = client.post("/internal/v1/ingestions", json=mail, headers=internal_headers).json()
    assert duplicate["duplicate"] and duplicate["task_id"] == task_id
    assert client.post(f"/api/tasks/{task_id}/decision", json={"decision": "approve"}).status_code == 200
    assert client.post(f"/api/tasks/{task_id}/decision", json={"decision": "approve"}).status_code == 200
    assert client.post(f"/api/tasks/{task_id}/decision", json={"decision": "reject"}).status_code == 409
    with database() as db:
        assert db.scalar(select(func.count()).select_from(Execution)) == 1
        assert db.scalar(select(func.count()).select_from(Job)) == 1
        assert db.scalar(select(func.count()).select_from(Analysis)) == 1
        events = db.scalars(select(Event).order_by(Event.id)).all()
        assert [e.data["state"] for e in events] == ["queued", "running", "awaiting_approval", "completed"]


def test_conflict_and_invalid_source(signed_in, mail, internal_headers):
    client = signed_in
    assert client.post("/internal/v1/ingestions", json=mail, headers=internal_headers).status_code == 202
    mail["text"] = "Different semantic content"
    assert client.post("/internal/v1/ingestions", json=mail, headers=internal_headers).status_code == 409
    mail.update(external_id="new", source="announcement")
    assert client.post("/internal/v1/ingestions", json=mail, headers=internal_headers).status_code == 422


def test_fixture_mode_rejects_real_mail(client, mail, internal_headers):
    mail["fixture"] = False
    assert client.post("/internal/v1/ingestions", json=mail, headers=internal_headers).status_code == 409


def test_approval_and_owner_checks(signed_in, database):
    client = signed_in
    task_id = client.post("/api/demo", json={}).json()["task_id"]
    assert client.post(f"/api/tasks/{task_id}/decision", json={"decision": "approve"}).status_code == 409
    with database.begin() as db:
        db.get(Task, task_id).owner_id = "another-student"
    assert client.get("/api/tasks").json() == []
    assert client.post(f"/api/tasks/{task_id}/decision", json={"decision": "approve"}).status_code == 404
    token = client.cookies.get("campus_session")
    assert main.read_events(token, 0) != []  # pre-existing events belong to original owner
    assert main.read_events(token, 9223372036854775807) == []


def test_logout_revokes_cookie_and_session(signed_in):
    assert signed_in.post("/api/logout", json={}).status_code == 200
    assert signed_in.get("/api/tasks").status_code == 401


def test_expiry(signed_in, database):
    with database.begin() as db:
        for session in db.scalars(select(Session)):
            session.expires_at = now() - timedelta(seconds=1)
    assert signed_in.get("/api/tasks").status_code == 401


def test_cursor_validation(signed_in):
    assert signed_in.get("/api/events", headers={"Last-Event-ID": "garbage"}).status_code == 400
    assert signed_in.get("/api/events", headers={"Last-Event-ID": "9" * 100}).status_code == 400
