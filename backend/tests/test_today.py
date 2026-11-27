from app import agents, worker
from app.config import settings
from app.deadlines import deadline_evidence
from app.models import Analysis, Task


def test_deadline_evidence_prioritizes_explicit_extension():
    source = ("Công bố ngày 15/11/2026. Sự kiện ngày 20/11/2026.\n"
              "Đã gia hạn *đến hết ngày 29/11/2026*.\n"
              "> Hạn cuối: 2026-11-25.\nHạn cuối: 31/11/2026.")
    result = deadline_evidence(source)
    assert result["proposed"] == "2026-11-29"
    assert [(e["date"], e["kind"]) for e in result["evidence"]] == [
        ("2026-11-29", "extension"), ("2026-11-25", "deadline"),
    ]
    assert not result["needs_review"]
    assert deadline_evidence("Hạn cuối: 19/11")["proposed"] is None
    assert deadline_evidence("Hạn cuối: 29/11/2026. Hạn cuối: 2026-12-01.")["needs_review"]


def test_live_projection_and_local_review(signed_in, database, mail, internal_headers, monkeypatch):
    fixture = signed_in.post("/internal/v1/ingestions", json=mail, headers=internal_headers)
    sample_id = fixture.json()["task_id"]
    assert worker.run_once()
    config = settings()
    monkeypatch.setattr(config, "ai_mode", "live")
    monkeypatch.setattr(config, "openai_api_key", "not-a-real-key")
    assert signed_in.post("/internal/v1/ingestions", json=mail, headers=internal_headers).status_code == 409
    real_mail = {**mail, "fixture": False, "external_id": "1abc234def", "subject": "Thông báo kiểm thử",
                 "text": "Gia hạn đến hết ngày 29/11/2026. Hạn cuối: 2026-11-26."}
    created = signed_in.post("/internal/v1/ingestions", json=real_mail, headers=internal_headers)
    assert created.status_code == 202
    real_id = created.json()["task_id"]
    with database.begin() as db:
        db.get(Task, real_id).state = "awaiting_approval"
        db.add(Analysis(task_id=real_id, result={
            "summary": "Đã gia hạn.", "suggested_action": "Kiểm tra thông báo.",
            "category": "academic", "priority": "high", "deadline": None, "agent": "mail",
            "provenance": "openai:test-provider",
        }))
    # Test metadata remains excluded even when a historical fixture was sent to OpenAI.
    with database.begin() as db:
        fixture_analysis = db.get(Analysis, sample_id)
        fixture_analysis.result = {**fixture_analysis.result, "provenance": "openai:test-provider"}

    api = "/api/v1/focus"
    page = signed_in.get(f"{api}/items?source=gmail&scope=unread").json()
    assert [item["id"] for item in page["items"]] == [real_id]
    item = page["items"][0]
    assert item["proposed"] == "2026-11-29"
    assert item["confirmed_deadline"] is None
    assert item["original_url"].endswith("/1abc234def")
    assert signed_in.get(f"{api}/items/{sample_id}").status_code == 404
    assert signed_in.get(f"{api}/overview").json()["suggested_deadlines"][0]["id"] == real_id
    url = f"{api}/items/{real_id}"
    assert signed_in.patch(url, json={"confirmed_deadline": "2026-12-01"}).status_code == 422
    assert signed_in.patch(url, json={"is_read": True, "important": True, "archived": True,
                                     "confirmed_deadline": "2026-11-29"}).status_code == 200
    assert not signed_in.get(f"{api}/items?source=gmail&scope=inbox").json()["items"]
    assert signed_in.get(f"{api}/items?scope=archive").json()["items"][0]["important"]
    approved = signed_in.post(f"/api/v1/tasks/{real_id}/decision", json={"decision": "approve"})
    assert approved.status_code == 200
    assert signed_in.get(url).json()["work_done"] is False
    assert signed_in.get(f"{api}/items?scope=calendar").json()["items"][0]["confirmed_deadline"] == "2026-11-29"
    status = signed_in.get(f"{api}/integrations").json()
    assert status["ai_configured"] and status["ai_last_success"] and status["gmail_last_import"]
    assert status["gmail_polling"] is None
    assert signed_in.get(f"{api}/profile").json()["display_name"] == "Nam Việt"
    assert signed_in.put(f"{api}/profile", json={"display_name": "  Việt  Nam  "}).status_code == 200
    assert signed_in.get(f"{api}/profile").json()["display_name"] == "Việt Nam"


def test_explicit_fixture_never_calls_provider_in_live_mode(mail, monkeypatch):
    monkeypatch.setattr(settings(), "ai_mode", "live")
    monkeypatch.setattr(agents.httpx, "Client", lambda **_: (_ for _ in ()).throw(AssertionError()))
    assert agents.reason({"envelope": mail}, "mail")["provenance"].startswith("fixture:")
