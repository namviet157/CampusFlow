"""Generate credential-free n8n imports. No private runtime data is read."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "n8n" / "workflows"


def node(name, kind, parameters, x=0, y=0, version=1, **extra):
    return {"id": name.lower().replace(" ", "-"), "name": name,
            "type": f"n8n-nodes-base.{kind}", "typeVersion": version,
            "position": [x, y], "parameters": parameters, **extra}


def workflow(number, title, nodes, edges):
    connections = {}
    for source, target in edges:
        connections.setdefault(source, {"main": [[]]})["main"][0].append(
            {"node": target, "type": "main", "index": 0})
    data = {"name": f"WF-{number:02} {title}", "active": False, "nodes": nodes,
            "connections": connections, "settings": {
                "executionOrder": "v1", "saveDataErrorExecution": "none",
                "saveDataSuccessExecution": "none", "saveManualExecutions": False,
                "callerPolicy": "workflowsFromSameOwner",
                "timezone": "UTC",
            }, "pinData": {}, "tags": []}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"WF-{number:02}.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def code(name, script, x=240, y=0):
    return node(name, "code", {"jsCode": script}, x, y, version=2)


def dispatcher(x=1000, y=0):
    return node("Dispatch", "executeWorkflow", {
        "workflowId": {"__rl": True, "value": "SELECT_IMPORTED_WF03_ID", "mode": "id"},
        "options": {"waitForSubWorkflow": True},
    }, x, y, version=1.2, retryOnFail=True, maxTries=3, waitBetweenTries=3000)


def http(name, url, x, y=0, **parameters):
    return node(name, "httpRequest", {"url": url, **parameters}, x, y, version=4.2,
                retryOnFail=True, maxTries=3, waitBetweenTries=3000)


def fixture(envelope):
    return code("Fixture envelope", "const payload = " + json.dumps(envelope) +
                "; payload.n8n_execution_id = String($execution.id); return [{json:payload}];")


def build():
    mail = json.loads((ROOT / "fixtures/gmail.json").read_text())
    # Set only the n8n execution metadata dynamically; source identity remains stable.
    fixture_node = fixture(mail)
    oauth = {"authentication": "genericCredentialType", "genericAuthType": "oAuth2Api"}
    workflow(1, "Student Gmail Monitor", [
        node("Manual fixture", "manualTrigger", {}), fixture_node,
        node("Gmail poll", "scheduleTrigger", {"rule": {"interval": [{"field": "minutes", "minutesInterval": 5}]}}, 0, 300, version=1.2, disabled=True),
        http("List Gmail messages", "https://gmail.googleapis.com/gmail/v1/users/me/messages", 240, 300,
             **oauth, sendQuery=True, queryParameters={"parameters": [
                 {"name": "q", "value": "newer_than:2d"}, {"name": "maxResults", "value": "100"}]},
             options={"timeout": 30000, "pagination": {"pagination": {
                 "paginationMode": "updateAParameterInEachRequest", "parameters": {"parameters": [
                     {"type": "qs", "name": "pageToken", "value": "={{ $response.body.nextPageToken }}"}]},
                 "paginationCompleteWhen": "other", "completeExpression": "={{ !$response.body.nextPageToken }}",
                 "limitPagesFetched": True, "maxRequests": 20, "requestInterval": 250,
             }}}),
        code("Message IDs", "return $input.all().flatMap(i => (i.json.messages || []).map(m => ({json:m})));", 460, 300),
        http("Read Gmail message", "={{ 'https://gmail.googleapis.com/gmail/v1/users/me/messages/' + $json.id + '?format=full' }}", 660, 300,
             **oauth, options={"timeout": 30000}),
        code("Gmail envelope", """return $input.all().map(i => {
  const m = i.json, headers = m.payload?.headers || [];
  const header = name => headers.find(h => h.name.toLowerCase() === name)?.value || '';
  const plain = p => p?.mimeType === 'text/plain' && p.body?.data
    ? Buffer.from(p.body.data, 'base64url').toString('utf8')
    : (p?.parts || []).map(plain).filter(Boolean).join('\\n');
  return {json: {schema_version:1, workflow_id:'WF-01', source:'gmail', fixture:false,
    external_id:m.id, n8n_execution_id:String($execution.id),
    subject:(header('subject') || '(no subject)').slice(0,300),
    sender:header('from').slice(0,320), text:(plain(m.payload) || m.snippet || '(empty message)').slice(0,20000)}};
});""", 860, 300), dispatcher(1100, 100),
    ], [("Manual fixture", "Fixture envelope"), ("Fixture envelope", "Dispatch"),
        ("Gmail poll", "List Gmail messages"), ("List Gmail messages", "Message IDs"),
        ("Message IDs", "Read Gmail message"), ("Read Gmail message", "Gmail envelope"), ("Gmail envelope", "Dispatch")])

    announcement = {**mail, "workflow_id": "WF-02", "source": "announcement",
                    "external_id": "fixture-announcement-001", "subject": "Library study hours extended",
                    "sender": "university@example.invalid", "text": "Library study rooms are open until 22:00 from 2026-11-15."}
    workflow(2, "University Announcement Monitor", [
        node("Manual fixture", "manualTrigger", {}), fixture(announcement),
        node("Campus schedule", "scheduleTrigger", {"rule": {"interval": [{"field": "hours", "hoursInterval": 6}]}}, 0, 300, version=1.2, disabled=True),
        node("University RSS", "rssFeedRead", {"url": "https://university.example.invalid/announcements.xml", "options": {}}, 240, 300, version=1.1),
        code("Announcement envelope", """return $input.all().map(i => { const a=i.json;
  if (!a.guid && !a.link) throw new Error('Stable announcement GUID/link required');
  return {json:{schema_version:1, workflow_id:'WF-02', source:'announcement', fixture:false,
    external_id:String(a.guid || a.link).slice(0,255), n8n_execution_id:String($execution.id),
    subject:String(a.title || 'Campus announcement').slice(0,300), sender:'University announcement feed',
    text:String(a.contentSnippet || a.content || a.title).slice(0,20000)}};
});""", 520, 300), dispatcher(800, 100),
    ], [("Manual fixture", "Fixture envelope"), ("Fixture envelope", "Dispatch"),
        ("Campus schedule", "University RSS"), ("University RSS", "Announcement envelope"), ("Announcement envelope", "Dispatch")])

    workflow(3, "AI Task Dispatcher", [
        node("Workflow input", "executeWorkflowTrigger", {"inputSource": "passthrough"}, version=1.1),
        node("Protected webhook", "webhook", {"httpMethod": "POST", "path": "campusflow-dispatch-v1",
            "authentication": "headerAuth", "responseMode": "lastNode", "options": {"responseCode": 202}}, 0, 260, version=2,
            webhookId="campusflow-dispatch-v1", disabled=True),
        code("Webhook body", "return [{json:$json.body}];", 220, 260),
        http("Enqueue only", "http://api:8000/internal/v1/ingestions", 500,
             method="POST", authentication="genericCredentialType", genericAuthType="httpHeaderAuth",
             sendBody=True, specifyBody="json", jsonBody="={{ JSON.stringify($json) }}", options={"timeout": 15000}),
        # Default subworkflow path ends at accepted API response; no waiting for AI.
    ], [("Workflow input", "Enqueue only"), ("Protected webhook", "Webhook body"), ("Webhook body", "Enqueue only")])
    workflow(4, "Daily Briefing", [
        node("Manual briefing", "manualTrigger", {}),
        node("Morning schedule", "scheduleTrigger", {"rule": {"interval": [{"field": "cronExpression", "expression": "0 7 * * *"}]}}, 0, 300, version=1.2, disabled=True),
        http("Read briefing context", "http://api:8000/internal/v1/briefing-context", 240,
             authentication="genericCredentialType", genericAuthType="httpHeaderAuth", options={"timeout": 15000}),
        code("Briefing envelope", """const day=$json.day; return [{json:{schema_version:1, workflow_id:'WF-04',
  external_id:$json.external_id, n8n_execution_id:String($execution.id), source:'briefing', fixture:$json.fixture,
  subject:'Daily briefing '+day, sender:'CampusFlow', text:$json.text.slice(0,20000)}}];""", 480),
        dispatcher(760),
    ], [("Manual briefing", "Read briefing context"), ("Morning schedule", "Read briefing context"),
        ("Read briefing context", "Briefing envelope"), ("Briefing envelope", "Dispatch")])
    print("Generated four inactive credential-free workflows in n8n/workflows")


if __name__ == "__main__":
    build()
