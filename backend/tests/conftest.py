import os
from pathlib import Path

os.environ.setdefault("INTERNAL_API_TOKEN", "test-internal-" + "a" * 40)
os.environ.setdefault("STUDENT_PASSWORD", "test-student-" + "b" * 24)
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ["AI_MODE"] = "fixture"
os.environ["ALLOW_TEST_FIXTURES"] = "true"

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import main, worker
from app.db import get_db


@pytest.fixture
def database(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path / 'test.db'}", connect_args={"check_same_thread": False})
    from sqlalchemy import event
    @event.listens_for(engine, "connect")
    def foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    config.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "migrations"))
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    factory = sessionmaker(engine, expire_on_commit=False)
    monkeypatch.setattr(main, "SessionLocal", factory)
    monkeypatch.setattr(worker, "SessionLocal", factory)

    def override_db():
        with factory() as db:
            yield db
    main.app.dependency_overrides[get_db] = override_db
    yield factory
    main.app.dependency_overrides.clear()
    engine.dispose()


@pytest.fixture
def client(database):
    with TestClient(main.app) as client:
        yield client


@pytest.fixture
def mail():
    import json
    return json.loads((Path(__file__).resolve().parents[2] / "fixtures/gmail.json").read_text())


@pytest.fixture
def internal_headers():
    from app.config import settings
    return {"Authorization": f"Bearer {settings().internal_api_token}"}


@pytest.fixture
def signed_in(client):
    from app.config import settings
    client.headers.update({"X-CampusFlow": "1"})
    assert client.post("/api/login", json={"password": settings().student_password}).status_code == 200
    return client
