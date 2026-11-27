"""Persist CampusFlow-local review state, profiles and worker observations."""
import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "item_review",
        sa.Column("task_id", sa.String(36), sa.ForeignKey("tasks.id"), primary_key=True),
        *[sa.Column(name, sa.Boolean(), nullable=False, server_default=sa.false())
          for name in ("is_read", "important", "archived", "work_done")],
        sa.Column("confirmed_deadline", sa.Date()),
    )
    op.create_table(
        "student_profiles",
        sa.Column("owner_id", sa.String(80), primary_key=True),
        sa.Column("display_name", sa.String(100), nullable=False),
    )
    op.execute(sa.text("INSERT INTO student_profiles (owner_id, display_name) VALUES ('student', 'Nam Việt')"))
    op.create_table(
        "worker_status",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("seen_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("state", sa.String(24), nullable=False),
    )


def downgrade():
    op.drop_table("worker_status")
    op.drop_table("student_profiles")
    op.drop_table("item_review")
