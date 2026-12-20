-- Update exclusion constraint to scope double-booking protection per staff member
ALTER TABLE appointments
    DROP CONSTRAINT IF EXISTS excl_no_overlapping_active_appointments;

ALTER TABLE appointments
    ADD CONSTRAINT excl_no_overlapping_active_appointments
    EXCLUDE USING gist (
        staff_id WITH =,
        appointment_date WITH =,
        tsrange((appointment_date + start_time), (appointment_date + end_time), '[)') WITH &&
    )
    WHERE (status IN ('PENDING', 'CONFIRMED') AND staff_id IS NOT NULL);
