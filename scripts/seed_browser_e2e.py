"""Create synthetic records only in the disposable browser test database."""
import os

from app.db import SessionLocal
from app.models import Analysis, Execution, Task

if os.environ.get("E2E_ISOLATED") != "1" or not os.environ["DATABASE_URL"].startswith("sqlite:///"):
    raise SystemExit("Browser test requires an isolated SQLite database")

with SessionLocal.begin() as db:
    execution = Execution(
        workflow_id="WF-01", external_id="1abcd234ef", n8n_execution_id="isolated-test",
        payload_hash="0" * 64,
    )
    db.add(execution)
    db.flush()
    task = Task(execution_id=execution.id, title="Thư thử trong cơ sở dữ liệu cách ly",
                source="gmail", agent="mail", state="awaiting_approval",
                payload={"fixture": False, "sender": "Test <test@example.invalid>",
                         "text": "Hạn cuối: 2026-11-25. Đã gia hạn đến hết ngày 29/11/2026."})
    db.add(task)
    db.flush()
    db.add(Analysis(task_id=task.id, result={
        "summary": "Mẫu kiểm thử giao diện.", "suggested_action": "Kiểm tra mốc hạn mới.",
        "category": "academic", "priority": "normal", "deadline": None,
        "agent": "mail", "provenance": "openai:isolated-test-double",
    }))
