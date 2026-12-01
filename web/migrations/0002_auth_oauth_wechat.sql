-- Add OAuth / WeChat login support to UncleWeng Stickers (uncleweng-stickers-db)

ALTER TABLE users ADD COLUMN avatar_url TEXT;
ALTER TABLE users ADD COLUMN provider_uid TEXT;

CREATE TABLE IF NOT EXISTS wechat_login_codes (
  code TEXT PRIMARY KEY,
  openid TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wechat_codes_expires ON wechat_login_codes(expires_at);
