"""Initial durable task and automation boundary.

Revision ID: 0001
"""
from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table("automation_workflows",
        sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("source", sa.String(32), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False))
    op.create_table("automation_executions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("workflow_id", sa.String(32), sa.ForeignKey("automation_workflows.id"), nullable=False),
        sa.Column("external_id", sa.String(255), nullable=False),
        sa.Column("n8n_execution_id", sa.String(100), nullable=False),
        sa.Column("payload_hash", sa.String(64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("workflow_id", "external_id", name="uq_execution_source"))
    op.create_table("tasks",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("owner_id", sa.String(80), nullable=False),
        sa.Column("execution_id", sa.String(36), sa.ForeignKey("automation_executions.id"), nullable=False, unique=True),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("source", sa.String(32), nullable=False),
        sa.Column("state", sa.String(32), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False))
    op.create_table("jobs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("task_id", sa.String(36), sa.ForeignKey("tasks.id"), nullable=False, unique=True),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("available_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("lease_until", sa.DateTime(timezone=True)),
        sa.Column("lease_token", sa.String(36)),
        sa.Column("last_error", sa.String(100)))
    op.create_index("ix_jobs_claim", "jobs", ["status", "available_at"])
    op.create_table("analyses",
        sa.Column("task_id", sa.String(36), sa.ForeignKey("tasks.id"), primary_key=True),
        sa.Column("result", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    op.create_table("approvals",
        sa.Column("task_id", sa.String(36), sa.ForeignKey("tasks.id"), primary_key=True),
        sa.Column("decision", sa.String(16), nullable=False),
        sa.Column("actor_id", sa.String(80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    op.create_table("events",
        sa.Column("id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), primary_key=True, autoincrement=True),
        sa.Column("owner_id", sa.String(80), nullable=False),
        sa.Column("task_id", sa.String(36), sa.ForeignKey("tasks.id"), nullable=False),
        sa.Column("type", sa.String(80), nullable=False),
        sa.Column("data", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False))
    op.create_index("ix_events_owner_id", "events", ["owner_id"])
    op.create_table("sessions",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column("owner_id", sa.String(80), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False))
    table = sa.table("automation_workflows", sa.column("id"), sa.column("name"), sa.column("source"), sa.column("enabled"))
    op.bulk_insert(table, [
        {"id": "WF-01", "name": "Student Gmail Monitor", "source": "gmail", "enabled": True},
        {"id": "WF-02", "name": "University Announcement Monitor", "source": "announcement", "enabled": True},
        {"id": "WF-03", "name": "AI Task Dispatcher", "source": "dispatcher", "enabled": True},
        {"id": "WF-04", "name": "Daily Briefing", "source": "briefing", "enabled": True},
    ])


def downgrade():
    for table in ["sessions", "events", "approvals", "analyses", "jobs", "tasks", "automation_executions", "automation_workflows"]:
        op.drop_table(table)
