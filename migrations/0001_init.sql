CREATE TABLE IF NOT EXISTS persona_os_snapshots (
  workspace_key TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_persona_os_snapshots_updated_at
  ON persona_os_snapshots (updated_at DESC);
