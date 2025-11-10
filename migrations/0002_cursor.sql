-- 0002_cursor.sql
CREATE TABLE IF NOT EXISTS cursor_sessions (
id TEXT PRIMARY KEY, -- session UUID per Cursor window
user TEXT, -- optional: macOS user or device id (hashed)
project TEXT, -- repo/workspace path or name
started_at TEXT NOT NULL,
last_seen_at TEXT NOT NULL,
status TEXT NOT NULL DEFAULT 'active', -- active|idle|ended|error
agent_profile TEXT, -- JSON: current Cursor agent config/settings
meta TEXT -- JSON: arbitrary metadata (model, branch)
);

CREATE TABLE IF NOT EXISTS cursor_events (
id TEXT PRIMARY KEY,
session_fk TEXT NOT NULL REFERENCES cursor_sessions(id),
ts TEXT NOT NULL,
type TEXT NOT NULL, -- e.g., command, diff, run, error, warning, log
level TEXT, -- info|warn|error|debug
payload TEXT NOT NULL, -- JSON payload (summaries, code diff, stdout)
tags TEXT -- CSV or JSON array tags
);
CREATE INDEX IF NOT EXISTS idx_cursor_events_sess_ts ON cursor_events(session_fk, ts);

CREATE TABLE IF NOT EXISTS cursor_interventions (
id TEXT PRIMARY KEY,
session_fk TEXT NOT NULL REFERENCES cursor_sessions(id),
rule_id TEXT NOT NULL, -- from policies table
fired_at TEXT NOT NULL,
decision TEXT NOT NULL, -- advise|warn|block|auto-fix
ai_reasoning TEXT, -- AI explanation (concise)
instruction TEXT, -- concrete instruction returned to Cursor
delivered INTEGER NOT NULL DEFAULT 0,
result TEXT -- JSON result from client acknowledging
);

CREATE TABLE IF NOT EXISTS cursor_policies (
id TEXT PRIMARY KEY,
name TEXT NOT NULL,
description TEXT NOT NULL,
is_active INTEGER NOT NULL DEFAULT 1,
condition TEXT NOT NULL, -- CEL-like string or JSON rule spec
action TEXT NOT NULL, -- advise|warn|block|auto-fix
ai_prompt TEXT, -- optional custom AI prompt per policy
created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
