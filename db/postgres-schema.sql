-- Optional PostgreSQL 16/17 Schema for On-Premise Windows 11 / Linux Deployment
-- Zero subscription cost: install PostgreSQL Community Edition locally (https://www.postgresql.org/download/windows/)

CREATE TABLE IF NOT EXISTS crm_state (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prospects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  industry TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL,
  employee_count INTEGER NOT NULL DEFAULT 25,
  revenue TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_title TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  estimated_lead_score INTEGER NOT NULL DEFAULT 75,
  opened_post_launch BOOLEAN NOT NULL DEFAULT FALSE,
  refreshed_from_web BOOLEAN NOT NULL DEFAULT FALSE,
  last_web_indexed_at TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'City',
  osm_id TEXT,
  source TEXT NOT NULL DEFAULT 'OpenStreetMap',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prospects_country_city ON prospects (country, city);
CREATE INDEX IF NOT EXISTS idx_prospects_osm_id ON prospects (osm_id);

CREATE TABLE IF NOT EXISTS email_config (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  email TEXT NOT NULL,
  imap_host TEXT NOT NULL,
  imap_port INTEGER NOT NULL DEFAULT 993,
  imap_secure BOOLEAN NOT NULL DEFAULT TRUE,
  smtp_host TEXT NOT NULL,
  smtp_port INTEGER NOT NULL DEFAULT 587,
  smtp_secure BOOLEAN NOT NULL DEFAULT FALSE,
  encrypted_secret TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
