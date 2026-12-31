-- Per-user call privacy policy (default: ALLOWLIST — only approved members can ring you)
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS call_policy VARCHAR(20) NOT NULL DEFAULT 'ALLOWLIST';

ALTER TABLE users
    DROP CONSTRAINT IF EXISTS chk_users_call_policy;

ALTER TABLE users
    ADD CONSTRAINT chk_users_call_policy
    CHECK (call_policy IN ('ALLOWLIST', 'EVERYONE', 'NOBODY'));

-- Explicit per-member call approval grants (auto-purged when either member is removed)
CREATE TABLE IF NOT EXISTS call_permissions (
    owner_id          UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    allowed_caller_id UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    granted_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (owner_id, allowed_caller_id)
);

CREATE INDEX IF NOT EXISTS idx_call_permissions_allowed
    ON call_permissions(allowed_caller_id);
