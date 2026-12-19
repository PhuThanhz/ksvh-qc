ALTER TABLE inspections ADD COLUMN accepted_at TIMESTAMP WITH TIME ZONE;

UPDATE inspections SET accepted_at = checkin_at WHERE checkin_at IS NOT NULL;
