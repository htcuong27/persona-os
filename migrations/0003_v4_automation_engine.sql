-- Persona OS V4: Autonomous Engine D1 Schema (Webhook Bridge & Cloud Scheduled Dispatches)

CREATE TABLE IF NOT EXISTS webhook_endpoints (
  user_id TEXT NOT NULL,
  persona_id TEXT NOT NULL,
  inbound_token_hash TEXT NOT NULL,
  outbound_publish_url TEXT,
  outbound_render_url TEXT,
  enabled_platforms TEXT NOT NULL DEFAULT '["tiktok","instagram","youtube","facebook"]',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, persona_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_webhook_endpoints_token
  ON webhook_endpoints (persona_id, inbound_token_hash);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  persona_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  activity_id TEXT NOT NULL,
  shot_id TEXT,
  platform TEXT,
  payload_json TEXT NOT NULL,
  consumed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_unconsumed
  ON webhook_events (user_id, persona_id, consumed, created_at ASC);

CREATE TABLE IF NOT EXISTS cloud_scheduled_dispatches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  persona_id TEXT NOT NULL,
  activity_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  target_url TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_cloud_dispatches_due
  ON cloud_scheduled_dispatches (status, scheduled_at ASC);

CREATE INDEX IF NOT EXISTS idx_cloud_dispatches_user_due
  ON cloud_scheduled_dispatches (user_id, status, scheduled_at ASC);
