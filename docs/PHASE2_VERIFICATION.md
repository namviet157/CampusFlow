# Phase 2 verification

The existing ten-page TanStack Start frontend is preserved. Explicit live mode
uses `/api/v1`, HttpOnly cookie authentication, TanStack Query task state and
SSE. Demo mode remains in memory. No external mail/calendar action is executed.

## Latest local rerun

- Backend pytest: **27 passed, 2 skipped**. The two PostgreSQL tests require
  `TEST_POSTGRES_URL`; SQLite does not verify PostgreSQL locking.
- Frontend Vitest: **36 passed** across six test files.
- TypeScript: `npx tsc --noEmit` passed.
- Production frontend build: `npm run build` passed with Nitro `node-server`.
- `scripts/test_e2e.py`: passed against a fresh temporary SQLite database,
  separate API/worker and Vite processes, with generated test credentials.
  Covers login, session restoration, task creation, awaiting review, approval,
  shared task state on Dashboard/Workspace/Office, ten desktop routes, mobile
  dashboard overflow and logout. No uncaught browser page errors.
  One expected anonymous `/me` 401 appears in the console.
  Vite also logs aborted-request errors during navigation/stream disconnect;
  the E2E assertions pass, but server output is not error-free.
- SSE unit coverage includes partial frames, malformed frames, EOF backoff,
  cursor resume, duplicate/older event suppression and session expiry.

## Earlier container run in this implementation session

Before the environment restarted:

- Frontend image built with Nitro's `node-server` preset and Node 24.
- Compose stack started with PostgreSQL, migrations, API, worker, frontend and
  n8n. Initial startup exposed a PostgreSQL initialization readiness race;
  bounded migration retries were added.
- Container backend suite: **29 passed**, including PostgreSQL-specific
  concurrent ingestion/claim and migration round-trip tests.
- Chromium task lifecycle passed through the container frontend on port 8080.
- n8n 2.46.6 imported WF-01/02/03/04. After storing the internal Header Auth
  credential and publishing WF-03, CLI execution of WF-01/02/04 produced
  Gmail-fixture, announcement-fixture and briefing tasks awaiting approval,
  each with `fixture:deterministic-v1` provenance.
- Production proxy smoke covered login, task lifecycle, idempotency, logout,
  SSE replay and Last-Event-ID resume. Internal browser paths returned 404;
  missing CSRF header returned 403; session cookie was HttpOnly, SameSite=Strict.

Docker is currently unavailable after the environment restart; these earlier
results are historical observations, not a claim that the stack is running now.
The previous test run recreated the newly created test volumes, discarding their
fixture data. Do not repeat volume deletion against user data.

## Remaining boundaries

- Gmail OAuth, real university feeds and live LLM calls remain **unverified**.
- n8n verification used CLI imports/executions, not editor UI automation,
  scheduled polling or the optional protected webhook.
- Frontend agent availability is configured metadata, not a worker health probe.
- Inbox, planner and profile fixtures are not persistent backend integrations.
- Browser rejection/cancellation/retry, forced network interruption, failed
  provider execution and expired-session scenarios need additional E2E coverage.
- No public deployment or production security review was performed.
