-- Apply once before deployment when Hibernate schema updates are disabled.
-- The ticket branch supplies 001_create_tickets.sql. No foreign key is required
-- here: this outbox consumes a ticket event without coupling its entity model.
CREATE TABLE IF NOT EXISTS acceptance_email_deliveries (
    ticket_id BIGINT PRIMARY KEY,
    recipient_email VARCHAR(320) NOT NULL,
    participant_name VARCHAR(255) NOT NULL,
    event_title VARCHAR(255) NOT NULL,
    event_date TIMESTAMP NOT NULL,
    location VARCHAR(1000) NOT NULL,
    access_token VARCHAR(255) NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('PENDING', 'FAILED', 'SENT')),
    attempts INTEGER NOT NULL CHECK (attempts >= 0),
    next_attempt_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    sent_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_acceptance_email_due
    ON acceptance_email_deliveries (next_attempt_at, ticket_id);
