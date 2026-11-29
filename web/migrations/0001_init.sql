-- Initial D1 schema for UncleWeng Stickers (uncleweng-stickers-db)

CREATE TABLE IF NOT EXISTS daily_quotas (
  quota_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS redeem_codes (
  code TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active',
  plan TEXT NOT NULL DEFAULT 'pro',
  duration_days INTEGER NOT NULL DEFAULT 30,
  redeemed_by_email TEXT,
  redeemed_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  name TEXT,
  provider TEXT,
  plan TEXT NOT NULL DEFAULT 'free',
  pro_expires_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  email TEXT,
  amount_cents INTEGER,
  currency TEXT,
  redeem_code TEXT,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

INSERT OR IGNORE INTO redeem_codes (code, status, plan, duration_days, created_at)
VALUES ('WENG-PRO-2026', 'active', 'pro', 365, strftime('%s','now') * 1000);
