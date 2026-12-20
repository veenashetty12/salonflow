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
    ('Elena Vance', 'Creative Director & Master Stylist', 'Specializes in precision cuts, editorial blowouts, and restorative botanical hair rituals.', 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&w=400&q=80', TRUE),
    ('Camille Laurent', 'Lead Holistic Esthetician', 'Trained in lymphatic sculpting facials, barrier renewal, and gentle clinical skincare.', 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?auto=format&fit=crop&w=400&q=80', TRUE),
    ('Maya Lin', 'Senior Nail & Spa Specialist', 'Known for minimalist gel artistry, meticulous cuticle care, and warm stone spa pedicures.', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80', TRUE);

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS staff_id BIGINT;
CREATE INDEX IF NOT EXISTS idx_appointments_staff_date ON appointments (staff_id, appointment_date, status);
