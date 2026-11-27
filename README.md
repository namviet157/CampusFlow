# CampusFlow AI Office

Private, local-only student workspace. **Tập trung hôm nay** shows real items already stored in CampusFlow. n8n owns external triggers, FastAPI owns business state, and a separate LangGraph worker handles AI requests. Work surfaces share PostgreSQL records and refresh over SSE.

## Start locally with Docker

Requires Docker Compose v2 with a **running Linux-container Docker engine**, Python 3.12+ for the configuration helper, and free ports 8080/5678.

```powershell
python scripts/configure.py
docker compose config --quiet
docker compose up --build -d
docker compose logs migrate api worker
```

1. Open **http://localhost:8080**. Sign in with `STUDENT_PASSWORD` from your local `.env` file. The session is an HttpOnly cookie; no token is stored in the browser.
2. Use **Tổng quan** to see what needs review, **Hộp thư** for imported mail, and **Lịch & công việc** for due dates. Confirm a sourced date to add it to the CampusFlow calendar.
3. **AI Workspace** shows saved AI outputs and accepts new AI requests when the backend provider is configured. Approving an output does not mark the work complete, send mail, or modify an outside calendar.
4. **Nguồn & tự động hóa** shows observed integration status. Open **http://localhost:5678** locally for n8n setup. See [n8n setup](docs/SETUP.md) before connecting sources or enabling a schedule.

The container proxies `/api` to FastAPI on the same origin. `VITE_API_MODE=live` selects the server-backed UI, independently of whether a live AI provider is available. The old in-memory UI is a disconnected development preview; it is not used by the Compose frontend. Use a separate test database/stack for fixtures.

For a new installation, after n8n starts, install the restricted [status projection](infra/n8n-status.sql) once to observe Gmail workflow configuration. In PowerShell:

```powershell
Get-Content -Raw infra/n8n-status.sql | docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d n8n
```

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
uv pip install --python .venv/Scripts/python.exe -r backend/requirements-browser.lock
cd frontend
npm ci
npx playwright install chromium
npm run build
cd ..
.venv/Scripts/python.exe -m pytest -c backend/pytest.ini backend/tests -q -ra
.venv/Scripts/python.exe scripts/test_e2e.py
```

`test_e2e.py` starts isolated loopback API/Vite servers and a real worker with a temporary SQLite database and generated credentials. Chromium tests cover fixture exclusion, inbox search and review flags, deadline confirmation, AI approval versus actual work status, shared state and reload, profile persistence, mobile navigation and sign-out. Ports 8000/5173 must be free. The test never accesses Gmail or an LLM.

The container stack is verified separately:

```powershell
docker compose --profile tests run --rm tests
```

This runs the same suite against the Dockerized PostgreSQL, including the two PostgreSQL-only locking and migration tests. n8n fixture acceptance is described in [docs/SETUP.md](docs/SETUP.md); Gmail, RSS and live AI remain disabled until their gates are met.
Or set `TEST_POSTGRES_URL` to a **disposable** PostgreSQL database and run pytest. PostgreSQL tests create a random schema, migrate it, test concurrent ingestion/claims and migration reversal, then drop only that schema. Do not point tests at a production database.

## Documents

- [PRD and Phase 1 acceptance criteria](docs/PRD.md)
- [Architecture, contracts, ownership and security](docs/ARCHITECTURE.md)
- [Tập trung hôm nay: data, status and verification](docs/TODAY.md)
- [n8n imports, read-only Gmail OAuth and live gates](docs/SETUP.md)
- [Implementation report and verified/unverified coverage](docs/IMPLEMENTATION_REPORT.md)

Dependency inputs are exact-pinned in `backend/requirements.txt`; full resolved pins are in `backend/requirements.lock`. Docker installs the lock. Frontend uses exact pins plus `package-lock.json`. Workflow exports are under `n8n/workflows/`; regenerate public templates with `python scripts/build_workflows.py`.
