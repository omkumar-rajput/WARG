-- Add rotatable workspace invite code so outsiders cannot join just by guessing the slug
ALTER TABLE organizations
    ADD COLUMN IF NOT EXISTS invite_code VARCHAR(16);

UPDATE organizations
SET invite_code = UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8))
WHERE invite_code IS NULL;

ALTER TABLE organizations
    ALTER COLUMN invite_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_organizations_invite_code
    ON organizations (invite_code);

-- Add read-only announcement mode on group channels (only ADMIN / MODERATOR can post)
ALTER TABLE conversations
    ADD COLUMN IF NOT EXISTS is_read_only BOOLEAN NOT NULL DEFAULT FALSE;
