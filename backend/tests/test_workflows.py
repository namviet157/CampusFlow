import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_export_safety_and_graph_integrity():
    paths = list((ROOT / "n8n/workflows").glob("WF-*.json"))
    assert len(paths) == 4
    for path in paths:
        document = json.loads(path.read_text())
        assert document["active"] is False
        assert not document["pinData"]
        names = {node["name"] for node in document["nodes"]}
        for node in document["nodes"]:
            assert "credentials" not in node
            if node["type"].endswith("scheduleTrigger") or node["type"].endswith("webhook"):
                assert node["disabled"] is True
        for source, connection in document["connections"].items():
            assert source in names
            for output in connection["main"]:
                assert all(edge["node"] in names for edge in output)


def test_dispatch_is_authenticated_and_async():
    document = json.loads((ROOT / "n8n/workflows/WF-03.json").read_text())
    request = next(node for node in document["nodes"] if node["name"] == "Enqueue only")
    assert request["parameters"]["genericAuthType"] == "httpHeaderAuth"
    assert request["parameters"]["url"].endswith("/internal/v1/ingestions")
    assert not any("openAi" in node["type"] for node in document["nodes"])
