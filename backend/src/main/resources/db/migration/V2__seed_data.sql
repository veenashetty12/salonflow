INSERT INTO salon_settings (
    id,
    salon_name,
    tagline,
    description,
    phone,
    email,
    address,
    instagram_url,
    facebook_url,
    slot_interval_minutes,
    opening_hours_json,
    holidays_json
) VALUES (
    1,
    'SalonFlow',
    'Your Beauty, Your Moment.',
    'Discover professional salon experiences designed around you. Relax, refresh and feel your best.',
    '+1 (555) 234-8910',
    'concierge@salonflow.example.com',
    '420 Mercer Street, Suite 2B, New York, NY 10013',
    'https://instagram.com',
    'https://facebook.com',
    30,
    '{"MONDAY":{"open":"09:00","close":"19:00","closed":false},"TUESDAY":{"open":"09:00","close":"19:00","closed":false},"WEDNESDAY":{"open":"09:00","close":"19:00","closed":false},"THURSDAY":{"open":"09:00","close":"20:00","closed":false},"FRIDAY":{"open":"09:00","close":"20:00","closed":false},"SATURDAY":{"open":"10:00","close":"18:00","closed":false},"SUNDAY":{"open":"10:00","close":"16:00","closed":true}}',
    '["2026-12-25","2027-01-01"]'
);

INSERT INTO service_categories (name, slug, display_order) VALUES
    ('Hair Care', 'hair-care', 1),
    ('Hair Styling', 'hair-styling', 2),
    ('Skin Care', 'skin-care', 3),
    ('Facial Treatments', 'facial-treatments', 4),
    ('Manicure & Pedicure', 'manicure-pedicure', 5);

INSERT INTO services (category_id, name, description, price, duration_minutes, image_url, active, featured) VALUES
    (1, 'Signature Botanical Hair Spa', 'Deeply restorative scalp massage and botanical conditioning ritual designed to revive shine, hydration, and strength.', 95.00, 60, 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
    (1, 'Keratin Silk Smoothing Treatment', 'Frizz-taming keratin infusion that leaves hair effortlessly smooth, luminous, and manageable for weeks.', 185.00, 90, 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80', TRUE, FALSE),
    (2, 'Tailored Cut & Signature Blowout', 'Precision haircut shaped to complement your features, finished with a voluminous, salon-grade blowout.', 85.00, 60, 'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
    (2, 'Editorial Event Styling', 'Refined updo or sculpted waves tailored for weddings, galas, and special occasions.', 120.00, 60, 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=900&q=80', TRUE, FALSE),
    (3, 'Barrier Renewal Skin Ritual', 'Gentle enzymatic exfoliation paired with ceramide-rich hydration to calm sensitivity and restore radiance.', 110.00, 60, 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=80', TRUE, FALSE),
    (4, 'Luminous Sculpting Facial', 'Targeted lymphatic drainage, micro-current toning, and botanical serums for visibly lifted, glowing skin.', 145.00, 75, 'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
    (4, 'Calming Rose Quartz Facial', 'Soothing mineral-rich facial using chilled rose quartz gua sha to reduce puffiness and deeply hydrate.', 130.00, 60, 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=900&q=80', TRUE, FALSE),
    (5, 'Minimalist Gel Manicure', 'Detailed cuticle care, nail shaping, strengthening base, and sheer or classic gel polish finish.', 55.00, 45, 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
    (5, 'Warm Stone Spa Pedicure', 'Mineral soak, gentle exfoliation, warm basalt stone massage, and hydrating mask for tired feet.', 75.00, 60, 'https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=900&q=80', TRUE, FALSE);
