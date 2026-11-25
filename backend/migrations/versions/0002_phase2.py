"""Phase 2: workspace tasks and per-task agent assignment.

Revision ID: 0002
Revises: 0001
"""
from alembic import op
import sqlalchemy as sa

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "tasks",
        sa.Column("agent", sa.String(24), nullable=False, server_default="supervisor"),
    )
    table = sa.table(
        "automation_workflows",
        sa.column("id"),
        sa.column("name"),
        sa.column("source"),
        sa.column("enabled"),
    )
    op.bulk_insert(
        table,
        [
            {
                "id": "WF-05",
                "name": "Student Workspace Task",
                "source": "workspace",
                "enabled": True,
            }
        ],
    )


def downgrade():
    op.execute("DELETE FROM automation_workflows WHERE id = 'WF-05'")
    op.drop_column("tasks", "agent")
