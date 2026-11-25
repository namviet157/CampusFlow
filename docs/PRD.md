# Product requirements · Phase 1

## Product and audience

CampusFlow AI Office is a private, single-student virtual workspace that reduces the effort of reviewing university mail and announcements. It suggests information and actions, never impersonates the student. The dashboard is the review surface; the 2D office is a second view of the same work.

## Architecture decision

n8n is the primary external automation engine. It owns Gmail polling, university feed schedules, authenticated webhooks, daily briefing schedules and integration retries. It does not own task status or run a competing AI supervisor. FastAPI owns authorization, ingestion, lifecycle, approvals and durable events. LangGraph owns structured reasoning inside a separate worker. PostgreSQL is authoritative for business data; n8n has an isolated database for its own configuration and execution internals.

## Phase 1 scope

- One configured student, private local deployment, password authentication and expiring server sessions.
- Fixture Gmail message through the internal ingestion contract, durable asynchronous job, Supervisor → Mail Agent, structured finding, persisted event, dashboard/office review, approval.
- Academic Agent for announcement inputs using the same graph boundary.
- n8n WF-01 through WF-04 import templates, exported inactive without credentials. Manual fixture branches require no OAuth. Scheduled live branches and webhook are disabled.
- Versioned schema migration, repeat-safe ingestion, bounded retries and worker crash recovery.
- Optional live structured OpenAI adapter, disabled without explicit configuration. No live-provider success claim.

## Non-goals

Email send, reply, delete, archive or mark-as-read; arbitrary agent tools; browser automation against student portals; autonomous approvals; calendar writes; push notifications; multi-user self-registration; public hosting; 3D movement; agents inventing work; large-scale distributed queue infrastructure.

## User stories and acceptance

| User story | Acceptance condition |
|---|---|
| Keep my workspace private | Anonymous API/SSE requests fail; internal token is not a browser credential; foreign-owner tasks are filtered |
| Try the flow without external accounts | Sample email queues immediately; separate worker emits a labeled deterministic fixture analysis |
| See what is actually happening | queued → running → awaiting_approval; SSE carries persisted events; reload retains the result |
| Decide what to keep | Keep/dismiss is authorized and repeat-safe; conflicting decisions fail; no external action occurs |
| Switch views | Dashboard and office show the same tasks, counts and decisions |
| Avoid duplicated tasks | Same workflow/source ID and semantic payload returns same task, even with a new n8n execution ID |
| Recover safely | Worker crash allows lease reclamation; stale worker writes are fenced; three attempts maximum |
| Connect Gmail later | Read-only OAuth scope configured in n8n; live mode deliberately enabled; no repository OAuth secrets |

## Staged rollout

1. **This phase:** validate fixture flow and local UI; test DB semantics when PostgreSQL is available. n8n import/runtime acceptance remains a separate gate.
2. Configure n8n owner account and internal header credential; run WF-01 manual fixture through WF-03. Verify API task ID and actual n8n execution mapping in PostgreSQL.
3. Configure read-only Gmail OAuth, review privacy/provider disclosure, enable live AI, then manually test one known email before enabling polling.
4. Set a real university RSS URL, validate its stable IDs and content, then enable its schedule. Review daily briefing timezone/contents before activation.
5. Future changes (multi-user OAuth, additional agents, new integration writes or public deployment) require a new design/security review and explicit approval.

## UI direction

Palette: office blue `#2558D9`, ink `#182E50`, paper `#F3F6FC`, pale blue `#EAF0FF`, review amber `#FFF0C7`, kept mint `#D8F0E4`. Trebuchet MS is the local display/body face with Segoe UI fallback. No external font requests. Left-aligned review content; navigation on the left and one shared review desk below either view.

```
Navigation | Headline + honest fixture/live badge
           | Review count + sample email action
           | [2D office only when selected]
           | Shared review desk + human decisions
```

The distinctive element is the campus-office floor plan with three workstations. Everything else stays restrained. Revised away from a generic metrics-card dashboard: no fabricated performance metrics, no animated autonomous agents, no separate office state. Accessible labels, keyboard focus, mobile stacking and no unsolicited motion.
