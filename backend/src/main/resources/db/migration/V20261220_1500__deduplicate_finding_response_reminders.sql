CREATE TABLE finding_response_reminders
(
    restaurant_id  BIGINT NOT NULL REFERENCES org_units (id) ON DELETE CASCADE,
    reminder_date  DATE NOT NULL,
    PRIMARY KEY (restaurant_id, reminder_date)
);
