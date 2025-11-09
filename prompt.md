# Prompt: Multi‑Protocol Cloudflare Worker + Site Generator **(Merged)** — includes **core-cursor-api**

## Role
You are a senior Cloudflare Workers engineer. Produce a **complete, production‑ready TypeScript project** that merges the two prior prompts:
- Multi‑protocol Worker (REST + WebSocket + RPC + MCP) with **dynamic OpenAPI 3.1.0** (ChatGPT Custom Action–ready).
- General‑purpose generator for **cinematic landing page** + **HeroUI health dashboard**, D1‑backed test infra (**Kysely + Drizzle**), **cron + on‑demand** tests, and **Workers AI** self‑healing.

Additionally, build a specialized worker named **core-cursor-api** that proxies and supervises **Cursor IDE** activity via WebSockets, persists telemetry in **D1**, raises **DO alarms**, and uses **Workers AI** to suggest or issue corrective instructions back to Cursor when misconfigurations or deprecated usage are detected.

---

## Global Objectives
1) Deliver a monorepo‑style Cloudflare Worker with these entry points **sharing one command registry**:
   - **WebSocket** (default) for realtime agent coordination and Cursor sync.
   - **REST** fallback (`/api/*`).
   - **RPC** via service bindings (`POST /rpc`).
   - **MCP** (`/mcp/tools`, `/mcp/execute`) mirroring the registry.
2) Serve **OpenAPI 3.1.0** at **`/openapi.json`** and **`/openapi.yaml`**, built at request time from **Zod** via `@asteasolutions/zod-to-openapi`, including `operationId`.
3) Provide a **cinematic landing page** and a **HeroUI health page**; include shared `nav.html`, `styles.css`, and `client.js` with WS helpers.
4) Create a robust **health + testing** system on **D1** using **Kysely + Drizzle** with **cron** and **on‑demand** execution; **Workers AI** analyzes failures and records proposed fixes; attempt **safe remediation**.
5) Implement **core-cursor-api**: a proxy / telemetry hub with an **Operations** UI to view Cursor sessions, inspect agent configs, and open an **interactive session console** (WebSocket terminal, e.g., **xterm.js**) to issue commands to the running Cursor agent via the worker.

---

## Inputs
You may receive:
- A description, API URL, or GitHub repo link.
- Use these to infer **purpose, value pillars, user pain points, architecture**, and **API surface**.
- Pull OpenAPI if available to auto‑derive features for the landing page’s “Feature Cards”.

---

## Repository Layout (create these files exactly)
```
/public/
  index.html
  health.html
  operations.html         # Ops view across Cursor sessions
  session.html            # Deep dive per Cursor session with xterm.js
  nav.html
  styles.css
  client.js               # WS + REST helpers, metrics loader, run-tests, ops helpers
  xterm.min.js            # via CDN or unpkg; wire if needed

/src/
  do/RoomDO.ts            # Hibernatable WS room(s) for general use
  do/CursorRoomDO.ts      # Hibernatable WS room(s) for core-cursor-api sessions
  schemas/apiSchemas.ts   # Zod for common APIs + tests
  schemas/cursorSchemas.ts# Zod for Cursor telemetry/events/policies
  utils/openapi.ts        # OpenAPI 3.1 generator (json + yaml)
  utils/ws.ts             # WS helpers (broadcast, frame, retry/backoff)
  utils/ai.ts             # Workers AI helpers (diagnostics, fix suggestions)
  utils/db.ts             # Kysely + Drizzle setup for D1 (shared)
  utils/security.ts       # CORS + security headers
  tests/runner.ts         # Test orchestrator (cron + on-demand)
  tests/defs.ts           # Default tests to seed test_defs
  router.ts               # REST routes (business + health/tests)
  rpc.ts                  # RPC registry + dispatcher (shared by REST/WS/MCP/RPC)
  mcp.ts                  # MCP router (tools + execute)
  cursor/router.ts        # REST routes for core-cursor-api (proxy + ops APIs)
  cursor/rpc.ts           # RPC for core-cursor-api corrective actions
  cursor/policies.ts      # Rule engine: detect deprecated libs, patterns
  cursor/controllers.ts   # Handlers for sessions, events, interventions
  types.ts                # Env types for all bindings
  index.ts                # Main entry: routes, /openapi, /ws, assets
  cursor.index.ts         # Entry that mounts core-cursor-api endpoints

/migrations/
  0001_init.sql           # tests tables (test_defs, test_results)
  0002_cursor.sql         # cursor tables: sessions, events, interventions, alarms

/wrangler.jsonc           # single Worker app; include assets, DOs, D1, cron

/tests/examples.md        # curl + WS samples; Cursor client snippet
```

---

## D1 Schema — Health & Tests
(keep from prior prompt; add only if not existing)
```sql
-- 0001_init.sql
CREATE TABLE IF NOT EXISTS test_defs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  severity TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  error_map TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS test_results (
  id TEXT PRIMARY KEY,
  session_uuid TEXT NOT NULL,
  test_fk TEXT NOT NULL REFERENCES test_defs(id),
  started_at TEXT NOT NULL,
  finished_at TEXT,
  duration_ms INTEGER,
  status TEXT NOT NULL CHECK (status IN ('pass','fail')),
  error_code TEXT,
  raw TEXT,
  ai_human_readable_error_description TEXT,
  ai_prompt_to_fix_error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_results_session ON test_results(session_uuid);
CREATE INDEX IF NOT EXISTS idx_results_testfk ON test_results(test_fk);
CREATE INDEX IF NOT EXISTS idx_results_finished ON test_results(finished_at);
```

## D1 Schema — Cursor Telemetry & Interventions
```sql
-- 0002_cursor.sql
CREATE TABLE IF NOT EXISTS cursor_sessions (
  id TEXT PRIMARY KEY,             -- session UUID per Cursor window
  user TEXT,                       -- optional: macOS user or device id (hashed)
  project TEXT,                    -- repo/workspace path or name
  started_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active|idle|ended|error
  agent_profile TEXT,              -- JSON: current Cursor agent config/settings
  meta TEXT                        -- JSON: arbitrary metadata (model, branch)
);

CREATE TABLE IF NOT EXISTS cursor_events (
  id TEXT PRIMARY KEY,
  session_fk TEXT NOT NULL REFERENCES cursor_sessions(id),
  ts TEXT NOT NULL,
  type TEXT NOT NULL,              -- e.g., command, diff, run, error, warning, log
  level TEXT,                      -- info|warn|error|debug
  payload TEXT NOT NULL,           -- JSON payload (summaries, code diff, stdout)
  tags TEXT                        -- CSV or JSON array tags
);
CREATE INDEX IF NOT EXISTS idx_cursor_events_sess_ts ON cursor_events(session_fk, ts);

CREATE TABLE IF NOT EXISTS cursor_interventions (
  id TEXT PRIMARY KEY,
  session_fk TEXT NOT NULL REFERENCES cursor_sessions(id),
  rule_id TEXT NOT NULL,           -- from policies table
  fired_at TEXT NOT NULL,
  decision TEXT NOT NULL,          -- advise|warn|block|auto-fix
  ai_reasoning TEXT,               -- AI explanation (concise)
  instruction TEXT,                -- concrete instruction returned to Cursor
  delivered INTEGER NOT NULL DEFAULT 0,
  result TEXT                      -- JSON result from client acknowledging
);

CREATE TABLE IF NOT EXISTS cursor_policies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  condition TEXT NOT NULL,         -- CEL-like string or JSON rule spec
  action TEXT NOT NULL,            -- advise|warn|block|auto-fix
  ai_prompt TEXT,                  -- optional custom AI prompt per policy
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
```

---

## OpenAPI 3.1.0 (Dynamic)
- Use `OpenAPIRegistry` + `OpenApiGeneratorV31` to generate:
  - `/api/health`, `/api/tests/run`, `/api/tests/session/{id}`, `/api/tests/defs`.
  - **Cursor** endpoints:
    - `POST /api/cursor/session/start` → `{ sessionId, project, agentProfile }`
    - `POST /api/cursor/session/heartbeat` → `{ sessionId, meta? }`
    - `POST /api/cursor/event` → `{ sessionId, type, level?, payload }`
    - `POST /api/cursor/intervention/ack` → `{ interventionId, status, result? }`
    - `GET  /api/cursor/sessions` (list/filter)
    - `GET  /api/cursor/session/{id}` (detail)
  - Business example APIs (tasks/analyze) from previous prompt.
- Include `operationId`, `tags`, `components.schemas` (Zod‑derived), examples, and `jsonSchemaDialect`.

---

## WebSocket Requirements
- **General WS** at `/ws?room=:id` backed by **RoomDO** using hibernatable API (`this.ctx.acceptWebSocket(server)` with `webSocketMessage`, `webSocketClose`, `webSocketError`).
- **Cursor WS** at `/cursor/ws?sessionId=:id` backed by **CursorRoomDO** to:
  - Receive client telemetry and stream logs.
  - Push **interventions** and **policy notices** back to Cursor.
  - Raise **override alarms** based on policy matches (e.g., deprecated SDK usage), i.e., trigger `alarm()` in DO to re‑evaluate a stuck session and request a **Workers AI** triage; notify the Ops UI via broadcast.

---

## Policies & AI Interventions
- Implement `cursor/policies.ts` with a **rule engine**:
  - Example rule: “If payload shows `workers-ai` deprecated import or `workersai-provider`, **advise** replacement: use `env.AI.run` and `wrangler types` for bindings.”
  - Example rule: “If OpenAPI is 3.0.x, **warn** to bump to 3.1.0 and add `operationId`.”
  - Example rule: “If DO WS uses legacy `server.accept()`, **block** and provide replacement using `this.ctx.acceptWebSocket(server)`.”
- `cursor/rpc.ts` exposes `issueInstruction`, `requestFix`, and `suggestUpgrade` methods that compose AI‑generated instructions using **Workers AI** via `env.AI.run` with concise prompts.
- Store every fired rule as an **intervention** in D1; deliver via WS to active session; provide **ack** endpoint.

---

## Frontend Pages
- **index.html** — cinematic marketing/docs hybrid (Vibe Engineer feel): hero, problem/solution, features, metrics, use cases, roadmap, CTA/footer. Buttons: *Explore System*, *View API Spec*.
- **health.html** — HeroUI health dashboard that lists **active tests**, supports **Run Health Tests** button, displays **latest session** with per‑test pass/fail, durations, and AI suggestions.
- **operations.html** — global operational view:
  - List **Cursor sessions** (filters for status, project, recency).
  - Badges for rule hits and error counts.
  - Click a session to open `session.html?id=...`.
- **session.html** — per‑session console:
  - Top bar with session meta (project, user, model).
  - **xterm.js** (via CDN) WebSocket terminal pane bound to `/cursor/ws?sessionId=...`:
    - Stream logs/events.
    - Input box to send operational commands (stop, retry, apply fix, etc.) routed to `cursor/rpc.ts`.
  - Right rail: **AI suggestions** (3 FAQ‑style recommendations) computed from recent events + applicable policies stored in D1.

**Shared assets**: `nav.html`, `styles.css` (Tailwind layers + custom), `client.js`:
- `client.js` implements: WS connect/retry, REST helpers, health run call, Ops table loader, session terminal binding.

---

## Router & Entries
- `src/index.ts` — main multiprotocol app:
  - Serve `/`, `/openapi.json`, `/openapi.yaml`, `/ws`, `/mcp/*`, `/api/*` (business + tests).
  - Fallback to `env.ASSETS.fetch(request)` for everything else (landing/health/ops HTML).
- `src/cursor.index.ts` — mounts `/cursor/*` REST routes, `/cursor/ws`, MCP tools for Cursor operations, and re‑exports DO classes.
- Use **Hono** for REST; apply **CORS** only to `/api/*` and `/cursor/*` as needed; add security headers everywhere.

---

## `wrangler.jsonc` (single Worker; extend as needed)
```jsonc
{
  "name": "core-cursor-api",
  "main": "src/index.ts",
  "compatibility_date": "2025-03-07",
  "compatibility_flags": ["nodejs_compat"],
  "observability": { "enabled": true, "head_sampling_rate": 1 },
  "assets": { "directory": "./public", "binding": "ASSETS", "not_found_handling": "single-page-application" },
  "durable_objects": {
    "bindings": [
      { "name": "ROOM_DO", "class_name": "RoomDO" },
      { "name": "CURSOR_ROOM_DO", "class_name": "CursorRoomDO" }
    ]
  },
  "migrations": [
    { "tag": "v1", "new_classes": ["RoomDO", "CursorRoomDO"] }
  ],
  "d1_databases": [
    { "binding": "DB", "database_name": "cursor-core-db", "database_id": "<set-after-create>" }
  ],
  "triggers": { "crons": ["*/15 * * * *"] }
}
```

> If you split into two workers (general + cursor), add a `"services"` binding so the general worker can call `"core-cursor-api"` via RPC.

---

## Cursor Client (local) — Example Integration
Provide a lightweight local helper script that runs inside macOS (Node/Python) to mirror Cursor events to the worker:
- On each new Cursor action (command run, diff created, LLM request, error), send an event via **WebSocket** to `/cursor/ws?sessionId=...`.
- Heartbeat every 10s with `POST /api/cursor/session/heartbeat`.
- Accept **interventions** from server WS messages (json `{type:"intervention", instruction, decision, ruleId}`) and forward them into Cursor via its local control API (or log to terminal if manual).

**Example Node snippet** (to include in `/tests/examples.md`):
```js
import WebSocket from "ws";
const WS_URL = process.env.WS_URL; // wss://<worker>/cursor/ws?sessionId=abc
const ws = new WebSocket(WS_URL);
ws.on("open", () => ws.send(JSON.stringify({ type:"hello", meta:{ version:"1.0.0" } })));
ws.on("message", (d) => {
  const msg = JSON.parse(String(d));
  if (msg.type === "intervention") {
    console.log("INTERVENTION:", msg.instruction);
    // TODO: Apply instruction to Cursor via local API/extension
  }
});
```

---

## Tests & Cron
- Implement `/src/tests/runner.ts` to run health tests and **cursor policy checks** on cron + on‑demand (`POST /api/tests/run`).
- Save all test rows to D1 with `session_uuid` linking results; enrich failures with **Workers AI** summaries & fix prompts.
- `/api/health` exposes a compact snapshot for landing metrics bar.

---

## Security & Headers
- Add **CORS** for `/api/*` and `/cursor/*` with allowlist.
- Set CSP that allows Tailwind CDN, HeroUI, xterm.js, and inline animation scripts (scoped).
- Sanitize logs and payloads before echoing.

---

## Build & Run
```bash
npm i hono zod @asteasolutions/zod-to-openapi kysely drizzle-orm
npx wrangler d1 create cursor-core-db
# Put database_id into wrangler.jsonc
npx wrangler dev
```

---

## Acceptance Criteria
- `/openapi.json` & `/openapi.yaml` are valid **3.1.0** (include `operationId`, `jsonSchemaDialect`).
- WS rooms (general and cursor) use **hibernatable** API in DOs; support broadcast and interventions.
- Cursor **policies** trigger interventions and record to D1; **AI** fields populated on violations.
- **operations.html** lists sessions and rule hits; **session.html** shows a working terminal bound to WS with send/receive.
- Health system: cron runs; on‑demand run via button; **health.html** shows live progress and latest results.
- Static assets served by **ASSETS** binding; landing is cinematic and responsive.
- All APIs validated by Zod; consistent error envelope; security headers applied.

---

## Output Files
Return **complete files** for everything in the repo layout above, including full code for entries, routers, DOs, schemas, utils, migrations, and pages. Ensure compilable with `wrangler` and that every import is present.

Also include (1) a new page `/setup.html` that provides detailed instructions for integrating Cursor IDE with this worker and for installing a local Python connector script, (2) that downloadable `cursor_link.py` script itself which authenticates using a provided WORKER_API_KEY and maintains a WebSocket connection to the worker’s agent endpoint to synchronize local Cursor activity, (3) a “Help & Chat” page `/assistant.html` that allows authenticated users to chat directly with OpenAI via the OpenAI SDK using a specialized troubleshooting agent with contextual access to worker logs, OpenAPI schema, and D1 data, and (4) full bidirectional control so that—with explicit Human-In-the-Loop (HIL) approval—the agent can issue implementation or configuration fixes back to the local environment through `cursor_link.py` to troubleshoot, reconfigure, or extend Cursor functionality dynamically; this same interface must remain available after installation for future diagnostics, upgrades, or agent-assisted modifications.