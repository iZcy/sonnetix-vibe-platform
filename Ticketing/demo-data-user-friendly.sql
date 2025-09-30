-- User-Friendly Demo Data for SonneTix Ticketing Service
-- Diverse event types with RFID card associations

-- Clear existing data
DELETE FROM ticket_validations;
DELETE FROM sales;
DELETE FROM tickets;
DELETE FROM event_cache;
DELETE FROM venue_cache;
DELETE FROM user_cache;

-- Demo Users with RFID cards
INSERT INTO user_cache (user_id, full_name, email) VALUES ('rfid-001', 'Sarah Chen', 'sarah.chen@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('rfid-002', 'Michael Rodriguez', 'michael.rodriguez@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('rfid-003', 'Aisha Patel', 'aisha.patel@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('rfid-004', 'David Kim', 'david.kim@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('rfid-005', 'Emma Thompson', 'emma.thompson@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('rfid-006', 'Carlos Santos', 'carlos.santos@email.com');
INSERT INTO user_cache (user_id, full_name, email) VALUES ('0004939694', 'Guest User', 'guest.user@email.com');

-- Diverse Event Categories
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('orchestra-winter-2025', 'Jakarta Symphony Orchestra - Winter Concert', '2025-12-15 19:30:00', 'concert-hall-jakarta', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('tech-seminar-ai-2025', 'Artificial Intelligence in Business Seminar', '2025-11-20 09:00:00', 'business-center-surabaya', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('zoo-safari-night-2025', 'Ragunan Zoo - Night Safari Experience', '2025-10-28 18:00:00', 'ragunan-zoo-jakarta', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('art-exhibition-2025', 'Modern Indonesian Art Exhibition', '2025-11-01 10:00:00', 'national-gallery-jakarta', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('cooking-workshop-2025', 'Traditional Indonesian Cooking Workshop', '2025-10-15 14:00:00', 'culinary-school-bandung', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('museum-archaeology-2025', 'Ancient Civilizations of Indonesia Tour', '2025-11-10 10:00:00', 'national-museum-jakarta', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('theater-shakespeare-2025', 'Hamlet - Modern Indonesian Adaptation', '2025-12-01 20:00:00', 'gedung-kesenian-jakarta', 'active');
INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES ('botanical-garden-tour-2025', 'Guided Orchid Garden Tour', '2025-10-22 08:00:00', 'bogor-botanical-garden', 'active');

-- Venues for diverse events
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('concert-hall-jakarta', 'Jakarta Concert Hall', 1200);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('business-center-surabaya', 'Surabaya Business Center', 300);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('ragunan-zoo-jakarta', 'Ragunan Zoo Jakarta', 500);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('national-gallery-jakarta', 'National Gallery of Indonesia', 200);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('culinary-school-bandung', 'Bandung Culinary Institute', 50);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('national-museum-jakarta', 'National Museum of Indonesia', 150);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('gedung-kesenian-jakarta', 'Gedung Kesenian Jakarta', 900);
INSERT INTO venue_cache (venue_id, name, capacity) VALUES ('bogor-botanical-garden', 'Bogor Botanical Garden', 100);

-- User Tickets - Sarah Chen (Orchestra & Art lover)
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-sarah-001', 'orchestra-winter-2025', 'concert-hall-jakarta', 'A-15', 'rfid-001', 'TKT-ORCH-001', 'premium', 85.00, 'USD', 'QR-SARAH-ORCH-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-sarah-002', 'art-exhibition-2025', 'national-gallery-jakarta', 'GENERAL', 'rfid-001', 'TKT-ART-001', 'standard', 15.00, 'USD', 'QR-SARAH-ART-001', 'active');

-- User Tickets - Michael Rodriguez (Tech & Business enthusiast)
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-michael-001', 'tech-seminar-ai-2025', 'business-center-surabaya', 'CONF-A-12', 'rfid-002', 'TKT-TECH-001', 'vip', 120.00, 'USD', 'QR-MICHAEL-TECH-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-michael-002', 'cooking-workshop-2025', 'culinary-school-bandung', 'KITCHEN-05', 'rfid-002', 'TKT-COOK-001', 'standard', 45.00, 'USD', 'QR-MICHAEL-COOK-001', 'active');

-- User Tickets - Aisha Patel (Family activities)
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-aisha-001', 'zoo-safari-night-2025', 'ragunan-zoo-jakarta', 'GROUP-A', 'rfid-003', 'TKT-ZOO-001', 'family', 30.00, 'USD', 'QR-AISHA-ZOO-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-aisha-002', 'botanical-garden-tour-2025', 'bogor-botanical-garden', 'TOUR-B', 'rfid-003', 'TKT-GARDEN-001', 'standard', 12.00, 'USD', 'QR-AISHA-GARDEN-001', 'active');

-- User Tickets - David Kim (Culture & History)
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-david-001', 'museum-archaeology-2025', 'national-museum-jakarta', 'TOUR-A-08', 'rfid-004', 'TKT-MUSEUM-001', 'standard', 18.00, 'USD', 'QR-DAVID-MUSEUM-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-david-002', 'theater-shakespeare-2025', 'gedung-kesenian-jakarta', 'B-22', 'rfid-004', 'TKT-THEATER-001', 'premium', 65.00, 'USD', 'QR-DAVID-THEATER-001', 'active');

-- User Tickets - Emma Thompson (Multiple interests)
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-emma-001', 'art-exhibition-2025', 'national-gallery-jakarta', 'GENERAL', 'rfid-005', 'TKT-ART-002', 'standard', 15.00, 'USD', 'QR-EMMA-ART-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-emma-002', 'orchestra-winter-2025', 'concert-hall-jakarta', 'C-45', 'rfid-005', 'TKT-ORCH-002', 'standard', 50.00, 'USD', 'QR-EMMA-ORCH-001', 'used');

-- User Tickets - Carlos Santos (Adventure & Learning)
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-carlos-001', 'zoo-safari-night-2025', 'ragunan-zoo-jakarta', 'GROUP-B', 'rfid-006', 'TKT-ZOO-002', 'standard', 25.00, 'USD', 'QR-CARLOS-ZOO-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-carlos-002', 'tech-seminar-ai-2025', 'business-center-surabaya', 'CONF-B-18', 'rfid-006', 'TKT-TECH-002', 'standard', 80.00, 'USD', 'QR-CARLOS-TECH-001', 'active');

-- User Tickets - Guest User (Special RFID card) - ALL EVENT TYPES + MISC ITEMS
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-001', 'orchestra-winter-2025', 'concert-hall-jakarta', 'VIP-A-01', '0004939694', 'TKT-ORCH-GUEST-001', 'vip', 120.00, 'USD', 'QR-GUEST-ORCH-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-002', 'tech-seminar-ai-2025', 'business-center-surabaya', 'CONF-VIP-01', '0004939694', 'TKT-TECH-GUEST-001', 'premium', 150.00, 'USD', 'QR-GUEST-TECH-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-003', 'zoo-safari-night-2025', 'ragunan-zoo-jakarta', 'SAFARI-PREMIUM-01', '0004939694', 'TKT-ZOO-GUEST-001', 'family', 45.00, 'USD', 'QR-GUEST-ZOO-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-004', 'art-exhibition-2025', 'national-gallery-jakarta', 'GALLERY-VIP', '0004939694', 'TKT-ART-GUEST-001', 'vip', 35.00, 'USD', 'QR-GUEST-ART-001', 'used');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-005', 'cooking-workshop-2025', 'culinary-school-bandung', 'KITCHEN-MASTER-01', '0004939694', 'TKT-COOK-GUEST-001', 'premium', 75.00, 'USD', 'QR-GUEST-COOK-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-006', 'museum-archaeology-2025', 'national-museum-jakarta', 'TOUR-PRIVATE-01', '0004939694', 'TKT-MUSEUM-GUEST-001', 'premium', 40.00, 'USD', 'QR-GUEST-MUSEUM-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-007', 'theater-shakespeare-2025', 'gedung-kesenian-jakarta', 'ORCHESTRA-A-01', '0004939694', 'TKT-THEATER-GUEST-001', 'vip', 95.00, 'USD', 'QR-GUEST-THEATER-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-008', 'botanical-garden-tour-2025', 'bogor-botanical-garden', 'TOUR-SPECIAL', '0004939694', 'TKT-GARDEN-GUEST-001', 'premium', 25.00, 'USD', 'QR-GUEST-GARDEN-001', 'active');

-- MISC ITEMS - Receipts, Coupons, Parking, etc.
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-009', 'parking-receipt-001', 'concert-hall-jakarta', 'PARKING-B2-15', '0004939694', 'PKG-ORCH-001', 'parking', 8.00, 'USD', 'QR-PARKING-001', 'used');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-010', 'food-coupon-001', 'business-center-surabaya', 'CAFE-VOUCHER', '0004939694', 'FOOD-COUP-001', 'coupon', 15.00, 'USD', 'QR-FOOD-COUP-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-011', 'merchandise-receipt-001', 'national-gallery-jakarta', 'SHOP-RECEIPT', '0004939694', 'MERCH-001', 'receipt', 22.50, 'USD', 'QR-MERCH-001', 'used');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-012', 'vip-lounge-access-001', 'gedung-kesenian-jakarta', 'LOUNGE-VIP', '0004939694', 'VIP-ACCESS-001', 'amenity', 35.00, 'USD', 'QR-VIP-LOUNGE-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-013', 'gift-shop-discount-001', 'bogor-botanical-garden', 'SHOP-20OFF', '0004939694', 'DISC-GIFT-001', 'discount', 0.00, 'USD', 'QR-DISCOUNT-001', 'active');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-014', 'beverage-receipt-001', 'ragunan-zoo-jakarta', 'CAFE-ORDER-4', '0004939694', 'BEV-RECEIPT-001', 'receipt', 12.75, 'USD', 'QR-BEV-001', 'used');
INSERT INTO tickets (id, event_id, venue_id, seat_id, owner_id, ticket_number, ticket_type, price_paid, currency, qr_code, status) VALUES ('ticket-guest-015', 'transport-voucher-001', 'culinary-school-bandung', 'TAXI-VOUCHER', '0004939694', 'TRANSPORT-001', 'voucher', 20.00, 'USD', 'QR-TRANSPORT-001', 'active');

-- Sales records
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-sarah-001', 'ticket-sarah-001', 'rfid-001', 85.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-sarah-002', 'ticket-sarah-002', 'rfid-001', 15.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-michael-001', 'ticket-michael-001', 'rfid-002', 120.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-michael-002', 'ticket-michael-002', 'rfid-002', 45.00, 'USD', 'bank', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-aisha-001', 'ticket-aisha-001', 'rfid-003', 30.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-aisha-002', 'ticket-aisha-002', 'rfid-003', 12.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-david-001', 'ticket-david-001', 'rfid-004', 18.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-david-002', 'ticket-david-002', 'rfid-004', 65.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-emma-001', 'ticket-emma-001', 'rfid-005', 15.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-emma-002', 'ticket-emma-002', 'rfid-005', 50.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-carlos-001', 'ticket-carlos-001', 'rfid-006', 25.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-carlos-002', 'ticket-carlos-002', 'rfid-006', 80.00, 'USD', 'bank', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-001', 'ticket-guest-001', '0004939694', 120.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-002', 'ticket-guest-002', '0004939694', 150.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-003', 'ticket-guest-003', '0004939694', 45.00, 'USD', 'bank', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-004', 'ticket-guest-004', '0004939694', 35.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-005', 'ticket-guest-005', '0004939694', 75.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-006', 'ticket-guest-006', '0004939694', 40.00, 'USD', 'bank', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-007', 'ticket-guest-007', '0004939694', 95.00, 'USD', 'card', 'completed');
INSERT INTO sales (id, ticket_id, buyer_id, amount, currency, payment_method, status) VALUES ('sale-guest-008', 'ticket-guest-008', '0004939694', 25.00, 'USD', 'card', 'completed');

-- Validation records
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-emma-orch', 'ticket-emma-002', 'rfid-scanner-01', 'success', 'Validated at concert entrance');
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-test-001', 'ticket-sarah-001', 'mobile-app-scanner', 'invalid', 'Attempted early entry');
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-zoo-001', 'ticket-aisha-001', 'gate-scanner-zoo', 'success', 'Family entry validated');
INSERT INTO ticket_validations (id, ticket_id, validated_by, result, notes) VALUES ('validation-guest-art', 'ticket-guest-004', 'rfid-scanner-gallery', 'success', 'VIP gallery access validated');