CREATE TABLE telegram_groups
(
    purpose          VARCHAR(20) PRIMARY KEY CHECK (purpose IN ('ASSIGNMENT', 'APPROVAL', 'REMEDIATION')),
    chat_id          BIGINT UNIQUE,
    title            VARCHAR(255),
    code_hash        VARCHAR(64) UNIQUE,
    code_expires_at  TIMESTAMPTZ,
    linked_by        BIGINT REFERENCES users (id) ON DELETE SET NULL,
    linked_at        TIMESTAMPTZ,
    last_success_at  TIMESTAMPTZ,
    binding_id       UUID UNIQUE,
    bot_removed      BOOLEAN NOT NULL DEFAULT false
);

INSERT INTO telegram_groups (purpose) VALUES ('ASSIGNMENT'), ('APPROVAL'), ('REMEDIATION');

ALTER TABLE notification_dispatches ALTER COLUMN user_id DROP NOT NULL;
