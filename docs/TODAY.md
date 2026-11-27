# Tập trung hôm nay

## Data and interaction

The Docker frontend uses authenticated `/api/v1/focus/*` resources over the
existing task, execution and analysis records. The old sample inbox, feed,
calendar, profile, activity metrics and integration labels belong to the
disconnected development preview. The server-backed UI never uses them as a
fallback. Production queries require an explicit non-fixture payload and
exclude fixture analysis provenance. OpenAI provenance alone does not make an
old test task real. New fixtures require `ALLOW_TEST_FIXTURES=true` and
`AI_MODE=fixture` in an isolated test environment.
The dashboard does not surface legacy AI briefings because they do not persist
per-item source references; it shows recent individual analyses instead.

Revision `0003` adds a local review row per task, a persistent student profile
and worker observations. Inbox read/important/archive controls work only in
CampusFlow. The scope/filter/search is over real email already imported; a
Gmail link uses the recorded Gmail message ID and assumes the original account
is the primary Gmail session. The timestamp called “CampusFlow nhận” is
ingestion time, not Gmail’s delivery time. External sources without a stored
safe permalink have no “open original” action.

An explicit valid `YYYY-MM-DD` or `DD/MM/YYYY` can be a deadline proposal when
its source phrase indicates a due date. A clear extension takes precedence;
other explicit dates from the same message, including quoted history, remain
visible. Conflicting current candidates require choosing a sourced date.
Mere publication and event dates are not automatically treated as deadlines.
There is no inference of missing day/year and no automatic cross-thread merge.
The user has to confirm a date locally. AI approval, date confirmation and
actual completion are three separate actions. No Google Calendar write is
performed. Older findings remain unchanged; the proposal is reconstructed
from the stored message.

## Integration signals

- The latest real import and successful OpenAI analysis are PostgreSQL
  observations, independent of the current AI setting.
- n8n reports HTTP readiness. The [read-only SQL projection](../infra/n8n-status.sql)
  provides workflow presence, references to OAuth credentials, the published
  schedule flag, and a status for the latest retained execution when available.
  It reads metadata only. The API role cannot query workflows or credentials
  directly. If the view is unavailable, workflow and schedule status are unknown.
- Attached OAuth does not prove the identity, scope or validity of the current
  token. This version cannot diagnose an expired OAuth grant from a generic
  workflow error, and does not probe Gmail to fill the gap. Neither a retained
  `running` record nor a ready n8n server proves a workflow is currently running.
- A recent worker loop observation indicates queue polling, not guaranteed
  upstream health. Retry/failure counts describe current real tasks.

## Verification in the local workspace

- Before migration: PostgreSQL contained one non-fixture Gmail import with
  a numeric n8n execution reference, saved OpenAI provenance and a persisted
  worker review event. Eight fixture records, including one with OpenAI
  provenance, were excluded without deletion. The fixture provenance and stored
  original analysis were not rewritten.
- After migration: the authorized Gmail record has the sourced extension
  `2026-11-29`, with older evidence retained. It remains **unconfirmed** in the
  real workspace. The previous AI output is retained in its original language;
  new OpenAI findings request Vietnamese. No Gmail or OpenAI call was made
  for this verification. The original-link element was verified without
  opening Gmail.
- The current API and worker were checked in live mode with fixtures disabled.
  The shell initially overrode `.env` with fixture mode; deployment was
  repeated using the project's `.env`. No configuration secrets were printed.
- Chrome against Compose on `localhost:8080`: ten routes at widths 1440
  and 390, no horizontal overflow, profile initials, original-link presence,
  the same deadline and item after reload across Inbox, Calendar and Workspace,
  Ctrl+K, focus on the selected item, and the offline banner appearing and
  clearing. No real message was included in screenshots or logs.
- Isolated browser E2E: worker fixture, fixture exclusion, inbox search and
  review flags, approving AI separately from work, confirming a sourced date,
  profile persistence and mobile detail navigation.
- Frontend typecheck, production build and 36 Vitest tests passed. Backend
  `docker compose --profile tests run --rm --build tests`: 32 tests passed,
  including PostgreSQL locking and migration checks.
- The status projection returned Gmail schedule off and OAuth references
  present. n8n workflows, credentials and polling were not changed.
