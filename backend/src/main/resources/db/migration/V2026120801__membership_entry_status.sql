ALTER TABLE household_memberships ADD entry_status VARCHAR(12) NOT NULL DEFAULT 'PERMANENT',
    ADD CONSTRAINT chk_membership_entry_status CHECK (entry_status IN ('PERMANENT','TEMPORARY'));

UPDATE household_memberships m JOIN residents r ON r.id=m.resident_id
SET m.entry_status='TEMPORARY' WHERE m.to_date IS NULL AND r.residency_status='TEMPORARY';
