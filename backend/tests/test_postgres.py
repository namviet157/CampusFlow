"""Real PostgreSQL-only locking/migration tests, never silently substituted with SQLite."""
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, func, select, text
from sqlalchemy.orm import sessionmaker

from app import worker
from app.contracts import Ingestion
from app.models import Event, Execution
from app.service import ingest

pytestmark = pytest.mark.postgres


@pytest.fixture
def postgres(monkeypatch):
    url = os.environ.get("TEST_POSTGRES_URL")
    if not url:
        pytest.skip("TEST_POSTGRES_URL unavailable: real PostgreSQL locking tests not executed")
    admin = create_engine(url)
    schema = "test_" + uuid4().hex
    with admin.begin() as connection:
        connection.execute(text(f'CREATE SCHEMA "{schema}"'))
    engine = create_engine(url, connect_args={"options": f"-csearch_path={schema}"})
    factory = sessionmaker(engine, expire_on_commit=False)
    monkeypatch.setattr(worker, "SessionLocal", factory)
    config = Config("alembic.ini")
    config.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "migrations"))
    try:
        with engine.begin() as connection:
            config.attributes["connection"] = connection
            command.upgrade(config, "head")
        yield factory, config, engine
    finally:
        engine.dispose()
        with admin.begin() as connection:
            connection.execute(text(f'DROP SCHEMA "{schema}" CASCADE'))
        admin.dispose()


def test_concurrent_ingestion_and_claim(postgres, mail):
    factory, _, _ = postgres
    def submit(_):
        with factory() as db:
            return ingest(db, Ingestion.model_validate(mail))
    with ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(submit, range(5)))
    assert len({r["task_id"] for r in results}) == 1
    with ThreadPoolExecutor(max_workers=4) as pool:
        claims = list(pool.map(lambda _: worker.claim(), range(4)))
    assert sum(claim is not None for claim in claims) == 1
    with factory() as db:
        assert db.scalar(select(func.count()).select_from(Execution)) == 1
        assert db.scalar(select(func.count()).select_from(Event)) == 2


def test_migration_round_trip(postgres):
    _, config, engine = postgres
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.downgrade(config, "base")
        command.upgrade(config, "head")
