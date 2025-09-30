-- Demo data for SonneTix Ticketing Service
-- Realistic event ticketing scenarios

-- Clear existing data
DELETE FROM ticket_validations;
DELETE FROM sales;
DELETE FROM tickets;
DELETE FROM event_cache;
DELETE FROM venue_cache;
DELETE FROM user_cache;

-- Demo Events
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('summer-concert-2025', 'Summer Music Festival 2025', '2025-07-15 19:00:00', 'grand-arena-jakarta', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('tech-conference-2025', 'Tech Innovation Summit', '2025-08-10 09:00:00', 'convention-center-bali', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('comedy-night-2025', 'Stand-up Comedy Night', '2025-06-20 20:00:00', 'theater-surabaya', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('food-festival-2025', 'Indonesian Food Festival', '2025-09-05 10:00:00', 'outdoor-park-bandung', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('basketball-final-2025', 'Championship Basketball Finals', '2025-11-25 15:00:00', 'sports-arena-medan', 'active');

-- Demo Venues
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('grand-arena-jakarta', 'Grand Arena Jakarta', 15000);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('convention-center-bali', 'Bali Convention Center', 5000);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('theater-surabaya', 'Royal Theater Surabaya', 800);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('outdoor-park-bandung', 'Bandung City Park', 10000);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('sports-arena-medan', 'Medan Sports Arena', 12000);

-- Demo Users
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-001', 'Ahmad Rizki', 'ahmad.rizki@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-002', 'Sari Dewi', 'sari.dewi@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-003', 'Budi Santoso', 'budi.santoso@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-004', 'Maya Putri', 'maya.putri@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-005', 'Reza Firmansyah', 'reza.firmansyah@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-006', 'Indira Sari', 'indira.sari@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-007', 'Teguh Wahyu', 'teguh.wahyu@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('user-008', 'Lila Anggraini', 'lila.anggraini@email.com');

-- Demo Tickets for Summer Concert
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-001', 'summer-concert-2025', 'grand-arena-jakarta', 'A1-001', 'user-001', 'TKT-20250715-SMRCNC001', 'vip', 150.00, 'USD', 'QR-SUMMER-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-002', 'summer-concert-2025', 'grand-arena-jakarta', 'A1-002', 'user-002', 'TKT-20250715-SMRCNC002', 'vip', 150.00, 'USD', 'QR-SUMMER-002', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-003', 'summer-concert-2025', 'grand-arena-jakarta', 'B2-015', 'user-003', 'TKT-20250715-SMRCNC003', 'general', 75.00, 'USD', 'QR-SUMMER-003', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-004', 'summer-concert-2025', 'grand-arena-jakarta', 'B2-016', 'user-004', 'TKT-20250715-SMRCNC004', 'general', 75.00, 'USD', 'QR-SUMMER-004', 'used');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-005', 'summer-concert-2025', 'grand-arena-jakarta', 'C3-045', 'user-005', 'TKT-20250715-SMRCNC005', 'student', 50.00, 'USD', 'QR-SUMMER-005', 'active');

-- Demo Tickets for Tech Conference
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-006', 'tech-conference-2025', 'convention-center-bali', 'CONF-001', 'user-006', 'TKT-20250810-TECHCONF001', 'premium', 200.00, 'USD', 'QR-TECH-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-007', 'tech-conference-2025', 'convention-center-bali', 'CONF-002', 'user-007', 'TKT-20250810-TECHCONF002', 'general', 120.00, 'USD', 'QR-TECH-002', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-008', 'tech-conference-2025', 'convention-center-bali', 'CONF-003', 'user-008', 'TKT-20250810-TECHCONF003', 'student', 60.00, 'USD', 'QR-TECH-003', 'active');

-- Demo Tickets for Comedy Night
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-009', 'comedy-night-2025', 'theater-surabaya', 'ROW1-SEAT05', 'user-001', 'TKT-20250620-COMEDY001', 'vip', 45.00, 'USD', 'QR-COMEDY-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-010', 'comedy-night-2025', 'theater-surabaya', 'ROW2-SEAT12', 'user-003', 'TKT-20250620-COMEDY002', 'general', 25.00, 'USD', 'QR-COMEDY-002', 'used');

-- Additional tickets for variety
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-011', 'food-festival-2025', 'outdoor-park-bandung', 'GENERAL-001', 'user-002', 'TKT-20250905-FOODFEST001', 'general', 30.00, 'USD', 'QR-FOOD-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-012', 'food-festival-2025', 'outdoor-park-bandung', 'GENERAL-002', 'user-004', 'TKT-20250905-FOODFEST002', 'general', 30.00, 'USD', 'QR-FOOD-002', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-013', 'food-festival-2025', 'outdoor-park-bandung', 'VIP-001', 'user-006', 'TKT-20250905-FOODFEST003', 'vip', 60.00, 'USD', 'QR-FOOD-003', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-014', 'basketball-final-2025', 'sports-arena-medan', 'COURT-A-001', 'user-007', 'TKT-20251125-BASKET001', 'premium', 80.00, 'USD', 'QR-BASKET-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-015', 'basketball-final-2025', 'sports-arena-medan', 'COURT-B-015', 'user-008', 'TKT-20251125-BASKET002', 'general', 50.00, 'USD', 'QR-BASKET-002', 'cancelled');

-- Demo Sales
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-001', 'ticket-001', 'user-001', 150.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-002', 'ticket-002', 'user-002', 150.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-003', 'ticket-003', 'user-003', 75.00, 'USD', 'bank', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-004', 'ticket-004', 'user-004', 75.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-005', 'ticket-005', 'user-005', 50.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-006', 'ticket-006', 'user-006', 200.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-007', 'ticket-007', 'user-007', 120.00, 'USD', 'bank', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-008', 'ticket-008', 'user-008', 60.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-009', 'ticket-009', 'user-001', 45.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-010', 'ticket-010', 'user-003', 25.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-011', 'ticket-011', 'user-002', 30.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-012', 'ticket-012', 'user-004', 30.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-013', 'ticket-013', 'user-006', 60.00, 'USD', 'bank', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-014', 'ticket-014', 'user-007', 80.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-015', 'ticket-015', 'user-008', 50.00, 'USD', 'card', 'refunded');

-- Demo Ticket Validations
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-001', 'ticket-004', 'gate-scanner-01', 'success', 'Validated at main entrance');
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-002', 'ticket-010', 'gate-scanner-02', 'success', 'Validated at theater entrance');
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-003', 'ticket-001', 'manual-validator-01', 'invalid', 'Attempted validation before event date');
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-004', 'ticket-004', 'gate-scanner-01', 'already_used', 'Duplicate scan attempt');