# n8n and Gmail setup

## A. Run the fixture workflow first

1. Start the stack using the root README. Visit `http://localhost:5678` **only on this computer**. Create the native n8n owner account with a unique password before importing workflows. Leave user management enabled. Enable MFA if offered by the installed edition.
2. Import `n8n/workflows/WF-03.json`, then WF-01, WF-02 and WF-04 using **Import from file**. All are inactive. All schedule triggers and the optional webhook node are disabled.
3. After assigning the credential in step 4, **publish WF-03** (n8n 2.x calls only the published version of a sub-workflow; a caller otherwise fails with “Workflow is not active and cannot be executed”). Use the workflow menu → **Publish**, or the CLI:
   ```powershell
   docker compose run --rm --no-deps n8n publish:workflow --id=<WF-03 id>
   ```
   Keep WF-01/02/04 inactive until their live gates are deliberately opened.
4. In n8n Credentials, create a **Header Auth** credential: name `Authorization`, value `Bearer ` followed by your local `.env` `INTERNAL_API_TOKEN`. Assign it to WF-03 **Enqueue only** and WF-04 **Read briefing context**. This is a credential-store entry, **not** a node parameter. Never paste secrets into JSON exports or workflow Code nodes. A published WF-03 keeps the credential reference; if you re-import WF-03, publish it again.
5. In every **Dispatch** Execute Sub-workflow node (WF-01/02/04), select the imported WF-03 from n8n's workflow selector. The exported placeholder `SELECT_IMPORTED_WF03_ID` must be replaced with the instance's actual workflow selection. WF-03 uses same-owner callers and passthrough inputs.
6. Run WF-01 using **Manual fixture**. Do **not** enable Gmail poll. Confirm WF-03's real HTTP result is 202 and contains a task ID. That acknowledges a queued task, not completed AI processing.
7. Sign in to the dashboard and watch it become **Cần bạn duyệt** (needs your review). If you already used the manual request button, this exact fixture intentionally deduplicates to that task (including a previously approved task). Do not expect another task.
8. WF-02 manual fixture exercises Academic Agent. WF-04 manual briefing reads the current API context and queues a local briefing. No Gmail OAuth or LLM key is needed in fixture mode.

API authentication is enforced even on the private Docker network. The browser proxy deliberately does not expose `/internal/`; n8n connects to `http://api:8000` over Compose networking. Do not change that to localhost inside n8n (localhost would mean the n8n container itself).

### Fixture acceptance already observed in this workspace

The pinned `docker.n8n.io/n8nio/n8n:2.46.6` image was started with the Compose stack, the four workflows were imported through the n8n CLI, the Header Auth credential was stored in n8n, WF-03 was published, and WF-01/WF-02/WF-04 were executed. Each dispatch returned HTTP 202 to n8n, and the tasks appeared in the API as `awaiting_approval` with provenance `fixture:deterministic-v1`:

- WF-01 → source `gmail`, task “Biology assignment: field journal”, Mail Agent
- WF-02 → source `announcement`, task “Library study hours extended”, Academic Agent
- WF-04 → source `briefing`, task “Daily briefing &lt;UTC date&gt;”, Supervisor

This verifies the n8n → private API → durable queue → worker → review path with deterministic fixtures. It does **not** verify Gmail OAuth, an RSS feed, an LLM provider or any external delivery. Re-run the same steps after changing n8n versions or importing edited workflows.

Actual Gmail must remain off until section B is complete and observed.

## B. Configure read-only Gmail OAuth (live gate)

Actual Gmail must remain off until all steps are complete. No OAuth client ID, client secret or refresh token belongs in repository files.

1. In Google Cloud Console, create/select a dedicated project, enable **Gmail API**, configure the OAuth consent screen and add only the intended student as a test user. University Workspace administrators may need to approve the app. Do not bypass school policy.
2. Create an **OAuth client ID → Web application**. Add exactly the **OAuth Redirect URL shown by n8n**. For this local configuration it is normally:
   `http://localhost:5678/rest/oauth2-credential/callback`.
3. In n8n create a **generic OAuth2 API** credential (not a broad Gmail node credential). Configure:

   | Field | Value |
   |---|---|
   | Grant type | Authorization Code |
   | Authorization URL | `https://accounts.google.com/o/oauth2/v2/auth` |
   | Access Token URL | `https://oauth2.googleapis.com/token` |
   | Scope | `https://www.googleapis.com/auth/gmail.readonly` **only** |
   | Auth URI query parameters | `access_type=offline&prompt=consent` |
   | Client ID / Client secret | Enter directly into n8n's credential UI |
   | Client authentication | Body (Google supports client secret in token request body) |

4. Connect the student account and inspect consent. Reject any requested send/modify/full-mail scope. Use this generic credential on both WF-01 **List Gmail messages** and **Read Gmail message** HTTP nodes.
5. Keep all other write nodes absent. The workflow lists and gets messages; it never marks mail read or changes labels. It reads `text/plain` MIME parts without attachments; HTML-only messages use Gmail's snippet, not a sanitized full HTML body.
6. Google testing-mode refresh tokens may expire after seven days for sensitive/restricted scopes. Gmail readonly is a restricted scope; broad distribution can require verification and additional assessments. A private test setup is not approval for public distribution. Reconnect via the UI when needed; never log or export refresh tokens.

## C. Enable live reasoning deliberately

Fixture mode **rejects** `fixture:false`; it will never fabricate a successful live Gmail analysis. Live mode sends ingested message text to the configured OpenAI model. Review this disclosure and any university data policies first.

1. Store a real `OPENAI_API_KEY` only in local `.env`. Set `AI_MODE=live`. Keep the pinned `OPENAI_MODEL` unless you validate a replacement's strict structured-output support.
2. Recreate API/worker with the new environment:
   `docker compose up -d --force-recreate api worker`
3. Confirm `/api/me` through the signed-in UI shows live mode. No fake fallback occurs if the provider fails; jobs retry and then fail visibly.
4. Before activating a schedule, run a controlled test of WF-01's live branch on a known test email. You can temporarily use a Manual Trigger connected to **List Gmail messages** in a local copy; disable its fixture branch, restrict the Gmail query to the known test email, and retain no credential-bearing export. Check actual source ID → n8n execution → API task → analysis provenance.
5. Only after that test succeeds, enable **Gmail poll**, save and activate WF-01. Start with a narrowly scoped query. Restore/choose the desired query explicitly.

Default polling is every five minutes, query `newer_than:2d`, up to 20 pages of 100 message IDs per run. No historical backfill or persistent Gmail cursor exists yet. A >2-day outage can miss messages; >2,000 matches can truncate coverage. This MVP is not a guaranteed archival monitor. Keep the filter narrow; add cursor-based history and monitoring before larger use. Ingestion deduplication handles overlapping polls. Subject/sender/body are bounded; original body/attachments are not fully archived.

## D. Other workflows

**WF-02:** Replace the `.example.invalid` RSS URL with an authorized real university feed, verify GUID/link stability and actual content, then enable its schedule (six hours) and activate. Only items currently present in that RSS feed are observed; no official university integration has been tested. Upstream text/GUID changes under an existing key produce 409 for operator review, not an extra task. URLs/GUIDs are capped at 255 characters: validate feed IDs before enabling to avoid truncation collisions.

**WF-04:** Default timezone is UTC, schedule 07:00. The API supplies a stable UTC date and `daily:YYYY-MM-DD` key. Once queued, reruns reuse the original snapshot and deduplicate, even after new mail arrives. It creates an in-app review item, **not** an outgoing daily email. No external delivery channel is implied.

**WF-03 optional webhook:** Leave disabled unless needed. Create a **separate random Header Auth credential** for the webhook, assign it to **Protected webhook**, enable that node, and activate the workflow. This credential is distinct from the outbound FastAPI bearer token. Test a request without the webhook credential is rejected before sending a valid envelope. A successful response reflects the actual enqueue response; errors must not be treated as AI completion. Do not publish port 5678 publicly.

## E. Failures, backups and verification

- 401: wrong/missing stored header credential. Do not hardcode a replacement in a node.
- 409: either live disabled, or same stable source ID with changed semantic content. Stop and inspect; retries alone will not resolve a content conflict.
- queued: check worker container, migrations and DB access. Health endpoint alone does not verify a worker.
- failed: three attempts exhausted. Inspect sanitized `jobs.last_error` and provider status without logging email bodies or secrets. No dead-letter replay UI exists yet.
- n8n execution error: node retries occur three times (3s spacing); a later poll may redeliver. No error workflow notification/escalation is implemented.
- Keep encrypted local backups of both databases and the n8n encryption key; backups still contain sensitive message data. No automated backup/restore or retention purge is implemented.
- Export workflows only with credentials unselected and no pinned/private runtime data. Prefer the generated templates here. Never commit `.env` or credential exports.

Final live acceptance requires actual authorized credentials and observed results. Neither a passed fixture test nor a configured OAuth screen constitutes a tested external integration.
