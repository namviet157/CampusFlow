# CampusFlow AI Office

Private, local-only student workspace. **Phase 1 defaults to fixture processing, not live AI or Gmail.** n8n owns external triggers; FastAPI owns business state; a separate LangGraph worker owns reasoning. Dashboard and 2D office share persisted task state over SSE.

## Start locally with Docker

Requires Docker Compose v2 with a **running Linux-container Docker engine**, Python 3.12+ for the configuration helper, and free ports 8080/5678.

```powershell
python scripts/configure.py
docker compose config --quiet
docker compose up --build -d
docker compose logs migrate api worker
```

1. Open **http://localhost:8080**. Use `STUDENT_PASSWORD` from your local `.env` file.
2. Click **Load sample email**. A durable job runs the fixture LangGraph, then the task becomes **Needs your review**.
3. Switch to **Virtual office**. It reflects the same task, not simulated progress.
4. **Keep item** records your approval. It does not send mail or submit work.
5. Open **http://localhost:5678** locally and create n8n's owner account immediately. Complete [n8n setup](docs/SETUP.md) to run the same fixture through n8n.

Secrets are generated locally, not printed or committed. `scripts/configure.py` refuses to overwrite an existing `.env`. Database initialization occurs only on a fresh volume; changing a password in `.env` alone does not rotate existing DB roles. Back up the n8n encryption key with its database. Do **not** delete volumes to troubleshoot without a backup.

```powershell
docker compose down
```

This stops the stack without deleting data. Nothing here authorizes a public deployment.

## Tests without Docker

This fallback tests **SQLite**, not PostgreSQL locking or n8n execution.

```powershell
uv venv .venv --python 3.12
uv pip install --python .venv/Scripts/python.exe -r backend/requirements.lock
cd frontend
npm ci
npx playwright install chromium
npm run build
cd ..
.venv/Scripts/python.exe -m pytest -c backend/pytest.ini backend/tests -q -ra
.venv/Scripts/python.exe scripts/test_e2e.py
```

`test_e2e.py` starts isolated loopback API/Vite servers and a real background worker, uses a temporary migrated database and generated test secrets, runs Chromium, and stops its processes. Ports 8000/5173 must be free. It never reads Gmail or calls an LLM.

Optional native Python Playwright smoke:

```powershell
uv pip install --python .venv/Scripts/python.exe -r backend/requirements-browser.lock
.venv/Scripts/python.exe scripts/test_e2e.py --python-smoke
```

For PostgreSQL tests, after starting Docker:

```powershell
docker compose --profile tests run --rm tests
```

Or set `TEST_POSTGRES_URL` to a **disposable** PostgreSQL database and run pytest. PostgreSQL tests create a random schema, migrate it, test concurrent ingestion/claims and migration reversal, then drop only that schema. Do not point tests at a production database.

## Documents

- [PRD and Phase 1 acceptance criteria](docs/PRD.md)
- [Architecture, contracts, ownership and security](docs/ARCHITECTURE.md)
- [n8n imports, read-only Gmail OAuth and live gates](docs/SETUP.md)
- [Implementation report and verified/unverified coverage](docs/IMPLEMENTATION_REPORT.md)

Dependency inputs are exact-pinned in `backend/requirements.txt`; full resolved pins are in `backend/requirements.lock`. Docker installs the lock. Frontend uses exact pins plus `package-lock.json`. Workflow exports are under `n8n/workflows/`; regenerate public templates with `python scripts/build_workflows.py`.
