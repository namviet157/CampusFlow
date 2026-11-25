from app import worker


def test_daily_context_reuses_original_snapshot(signed_in, internal_headers):
    client = signed_in
    before = client.get("/internal/v1/briefing-context", headers=internal_headers).json()
    envelope = {"schema_version": 1, "workflow_id": "WF-04", "external_id": before["external_id"],
        "n8n_execution_id": "briefing-1", "source": "briefing", "fixture": before["fixture"],
        "subject": "Daily briefing " + before["day"], "sender": "CampusFlow", "text": before["text"]}
    assert client.post("/internal/v1/ingestions", headers=internal_headers, json=envelope).status_code == 202
    worker.run_once()
    client.post("/api/demo", json={})
    worker.run_once()
    after = client.get("/internal/v1/briefing-context", headers=internal_headers).json()
    assert before == after
    assert client.post("/internal/v1/ingestions", headers=internal_headers, json=envelope).json()["duplicate"]
