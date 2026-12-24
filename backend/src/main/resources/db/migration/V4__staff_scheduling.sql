CREATE TABLE staff (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    specialty VARCHAR(120) NOT NULL,
    bio TEXT,
    avatar_url VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO staff (full_name, specialty, bio, avatar_url, active) VALUES
    ('Elena Vance', 'Creative Director & Master Stylist', 'Specializes in precision cuts, editorial blowouts, and restorative botanical hair rituals.', '/images/staff-1.jpg', TRUE),
    ('Camille Laurent', 'Lead Holistic Esthetician', 'Trained in lymphatic sculpting facials, barrier renewal, and gentle clinical skincare.', '/images/staff-2.jpg', TRUE),
    ('Maya Lin', 'Senior Nail & Spa Specialist', 'Known for minimalist gel artistry, meticulous cuticle care, and warm stone spa pedicures.', '/images/staff-3.jpg', TRUE);

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS staff_id BIGINT;
CREATE INDEX IF NOT EXISTS idx_appointments_staff_date ON appointments (staff_id, appointment_date, status);
