-- Add lightweight metadata on messages; store raw binary media separately so history queries stay blazing fast
ALTER TABLE messages
    ADD COLUMN IF NOT EXISTS msg_type VARCHAR(16) NOT NULL DEFAULT 'TEXT',
    ADD COLUMN IF NOT EXISTS media_mime VARCHAR(64),
    ADD COLUMN IF NOT EXISTS media_duration_ms INTEGER;

CREATE TABLE IF NOT EXISTS message_media (
    message_id UUID   PRIMARY KEY REFERENCES messages(id) ON DELETE CASCADE,
    data       BYTEA  NOT NULL
);
