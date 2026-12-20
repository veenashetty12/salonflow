CREATE TABLE staff_services (
    staff_id BIGINT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    service_id BIGINT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    PRIMARY KEY (staff_id, service_id)
);

-- Elena Vance (1): Hair Care (1, 2) & Hair Styling (3, 4)
INSERT INTO staff_services (staff_id, service_id) VALUES (1, 1), (1, 2), (1, 3), (1, 4);

-- Camille Laurent (2): Skin Care (5) & Facial Treatments (6, 7)
INSERT INTO staff_services (staff_id, service_id) VALUES (2, 5), (2, 6), (2, 7);

-- Maya Lin (3): Manicure & Pedicure (8, 9)
INSERT INTO staff_services (staff_id, service_id) VALUES (3, 8), (3, 9);
