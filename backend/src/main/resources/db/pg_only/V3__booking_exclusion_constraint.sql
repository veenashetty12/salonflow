-- Future-ready column for multi-staff scheduling in v2
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS staff_id BIGINT NULL;

-- Database-level concurrency protection against overlapping active appointments
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE appointments
    ADD CONSTRAINT excl_no_overlapping_active_appointments
    EXCLUDE USING gist (
        appointment_date WITH =,
        tsrange((appointment_date + start_time), (appointment_date + end_time), '[)') WITH &&
    )
    WHERE (status IN ('PENDING', 'CONFIRMED'));
