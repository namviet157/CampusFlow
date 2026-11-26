# Architecture and contracts

## Ownership and flow

```text
Gmail (readonly) / campus RSS / schedules / protected webhook
                         │
                        n8n
           WF-01 / WF-02 / WF-04 → WF-03
                         │ Bearer credential, JSON v1
                         ▼
             FastAPI /internal/v1/ingestions
                         │ single transaction
           execution + task + job + queued event
                         │ 202 (not AI completion)
                         ▼
       PostgreSQL queue ← separate Python worker
                         │ claim/commit lease
                   LangGraph Supervisor
                  ↙                   ↘
             Mail Agent          Academic Agent
                         │ validated Finding
           analysis + awaiting_approval event
                         ▼
      FastAPI cookie-authenticated /api/v1 + SSE
                         ▼
        TanStack Query task store → Dashboard / Workspace / 2D Office
                         │ human decision
              approval + terminal state + event
```

The browser talks to its own origin only. In development Vite proxies `/api` to FastAPI; in the container the Node server (`src/server.ts`) proxies `/api` to `http://api:8000` on the private Compose network. The session cookie therefore stays first-party and no container hostname appears in browser code. `/internal/` is never proxied.

Dashboard, AI Workspace and Virtual Office all render the same server task list from TanStack Query. SSE updates coalesce into that cache and trigger a reconciliation fetch on terminal states; demo mode keeps the same shape entirely in memory. n8n receives the accepted task ID; it never waits for AI or sets task state. No in-process FastAPI background tasks and no Redis required in this slice.

## Persistence and reliability

Alembic revision `0001` creates:

| Table | Purpose |
|---|---|
| automation_workflows | Registered source/workflow mapping and enable gate |
| automation_executions | Unique `(workflow_id, external_id)`, first upstream n8n execution ID, semantic SHA-256 |
| tasks | Owner, state, immutable ingestion envelope, timestamps |
| jobs | Durable queue, attempts, available time, lease token, expiry, sanitized error class |
| analyses | One validated structured result/provenance per task |
| approvals | One immutable human decision/actor per task |
| events | Persisted ordered task-state events, scoped to owner |
| sessions | SHA-256 session token hashes and expiry, never raw tokens |

Ingestion creates execution/task/job/event atomically. Unique constraint conflicts are resolved by reading the existing execution after rollback. Same semantic payload returns `duplicate:true`; same key with changed content returns 409. `n8n_execution_id` is excluded from the semantic hash because a retry can run in another n8n execution. This table maps the **first upstream execution**, not a complete log of retry attempts or the dispatcher's own execution.

PostgreSQL workers use `FOR UPDATE SKIP LOCKED`, commit the running lease, perform reasoning **outside** a transaction, then lock the job and fence writes by lease token. Default lease is 180s; live HTTP timeout is 60s. The lease is not heartbeated in this slice. Recovery may repeat a provider call (and its billing), but cannot commit two analyses. A future long-running tool must add heartbeats or a bounded processing deadline. Retries use 2s then 4s delays, at most three attempts; a final abandoned lease becomes failed. No automatic or UI replay of terminal failures; operator diagnosis first.

This is **at-least-once computation**, not exactly-once execution. All current tools are read-only. Future side effects need their own idempotency keys and outbox/approval design.

Events are inserted in the same transaction as state. PostgreSQL transaction advisory lock `78214501` serializes event allocation through commit, preventing a lower sequence ID committed later from being missed by SSE cursors. A single global event lock is acceptable for one student; shard it deliberately before scaling. The stream reads ordered batches of 100, supports `Last-Event-ID`, polls the durable log once a second, and checks session expiry on every batch. There is no volatile event bus. Reconnect replays persisted events; the UI re-fetches current tasks and coalesces concurrent refreshes. No full message body is broadcast in events.

SQLite exists only for portable tests; it does **not** validate multi-worker locks or advisory-lock ordering.

## State machine

```text
queued → running → awaiting_approval → completed (keep)
             │                    └→ rejected (dismiss)
             ├→ queued (retry budget remains)
             └→ failed (budget exhausted)
```

Lease reclamation may emit `running` again. No client can set arbitrary state. Approvals lock the task, require owner and `awaiting_approval`, and repeat the same decision safely. Keeping is only a local organizational decision, not authorization for an external write.

## HTTP contracts

Internal endpoints require `Authorization: Bearer <INTERNAL_API_TOKEN>` and are not proxied to browsers:

- `POST /internal/v1/ingestions`: v1 JSON, 202 persisted/queued or duplicate, 409 conflicting key/live disabled, 422 invalid source/schema, 401 missing/bad token.
- `GET /internal/v1/briefing-context`: bounded pending review titles (max 30), fixture flag, UTC day and stable external ID. After a briefing exists for that day, returns its original text for retry stability. Briefings exclude other briefing tasks.

Example public fixture contract: [`fixtures/gmail.json`](../fixtures/gmail.json). Allowed workflows: WF-01/gmail, WF-02/announcement, WF-04/briefing. WF-03 is transport, not a new source identity. Required fields: `schema_version:1`, workflow ID, stable `external_id`, upstream execution ID, source, explicit `fixture`, subject, sender, text. No caller-controlled owner. Extra fields are rejected; text limited to 20,000 characters, subject 300. Live integration data is rejected while `AI_MODE=fixture`.

Browser API uses an HttpOnly SameSite=Strict session cookie. The current version is `/api/v1`; the same router is still mounted at `/api` for backward compatibility, and new clients use `/api/v1`:

- `POST /api/v1/login`, `POST /api/v1/logout`, `GET /api/v1/me`
- `GET /api/v1/tasks` (latest 200; no pagination yet)
- `POST /api/v1/tasks` with `{ "title": str, "client_id": str }` (idempotent per client ID per owner)
- `GET /api/v1/tasks/{id}` and `GET /api/v1/tasks/{id}/history`
- `POST /api/v1/tasks/{id}/decision` with `{ "decision": "approve" | "reject" }`
- `POST /api/v1/tasks/{id}/cancel`, `POST /api/v1/tasks/{id}/retry`
- `GET /api/v1/agents`
- `POST /api/v1/demo` (fixed fixture ID; fixture mode only)
- `GET /api/v1/events` (SSE, task events, monotonic event IDs, session_expired event)

Every browser mutation requires `X-CampusFlow: 1`; supplied Origin must equal `PUBLIC_ORIGIN`. No permissive CORS. Internal bearer tokens cannot log into browser APIs and session cookies cannot authenticate internal APIs. Health checks verify DB reachability only, **not** worker/n8n/Gmail health.

## Agent/tool contracts

| Component | Input → output | Authority |
|---|---|---|
| Supervisor | Validated envelope → mail/academic route | Deterministic source routing, no tools/DB writes |
| Mail Agent | Gmail or briefing envelope → Finding | Summarize/classify; explicit-date candidates |
| Academic Agent | Announcement envelope → Finding | Academic classification; explicit-date candidates |
| `read_message` | Ingestion dict → bounded untrusted plain text | Pure/read-only, no mailbox access |
| `extract_explicit_dates` | Text → valid literal ISO date strings | Pure/read-only, no inferred dates |
| live structured adapter | Context → schema-validated Finding | One OpenAI call, no function/tool calling |

Finding: summary, category (academic/administrative/general/briefing), priority (low/normal/high), suggested_action, nullable explicit deadline. Persistence adds agent and provenance. Fixture mode uses a deterministic test double inside the actual LangGraph nodes and labels results `fixture:deterministic-v1`; it is **not an LLM test**. Live mode uses a pinned model ID and strict JSON schema, then validates locally. Refusals/malformed/provider failures enter the bounded job retry path. Deadlines not literally present in source text are discarded.

Agent prompts treat message text as untrusted data. No send/delete/modify credentials or tools exist. This reduces prompt-injection authority but does not prove model summaries are accurate. Human review is always required. Live mode sends message text to OpenAI; obtain informed consent first.

## Security and operational limits

- Loopback host ports only. API/PostgreSQL have no host ports. The frontend reverse proxy exposes `/api/` but blocks `/internal/`.
- n8n native owner authentication must be initialized locally; no removed/deprecated n8n basic-auth flags. Do not use a tunnel or reverse proxy to expose its first-run setup page.
- Separate n8n and application DB roles/databases, encrypted n8n credential storage, env access blocked in workflow nodes. Workflows contain no keys, credential IDs, private data or pinned runtime data.
- n8n success/error/manual execution persistence disabled to reduce mail retention. The editor can still show manual data in memory; do not share screenshots/exports. Application PostgreSQL intentionally stores ingested text; use disk encryption, local backups and least-privilege host access.
- High-entropy generated single-student password; cookie sessions expire after 12h and logout revokes them. This is not an institutional identity provider. App-level account lockouts, secret rotation UI, retention policies, audit export, backup restoration tests and multi-user membership are deferred.
- Local HTTP uses non-Secure cookies intentionally. Public access is not approved: it would require HTTPS, secure-cookie settings (including n8n), rate limits, stronger authentication and a separate threat review.
- Secrets are environment variables/local `.env`; never return them from API, Vite build variables or workflow code. Backup n8n key separately. Containers/images have not been vulnerability-scanned here.
