-- Simple SQLite schema for ticketing service
CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    venue_id TEXT NOT NULL,
    seat_id TEXT,
    owner_id TEXT NOT NULL,
    ticket_number TEXT UNIQUE NOT NULL,
    ticket_type TEXT DEFAULT 'standard',
    price_paid REAL NOT NULL,
    currency TEXT DEFAULT 'IDR',
    status TEXT DEFAULT 'active',
    qr_code TEXT UNIQUE NOT NULL,
    used_at TEXT,
    validated_by TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL,
    buyer_id TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'IDR',
    payment_method TEXT DEFAULT 'mock',
    status TEXT DEFAULT 'completed',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ticket_validations (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL,
    validated_by TEXT NOT NULL,
    result TEXT NOT NULL,
    notes TEXT,
    validated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS event_cache (
    event_id TEXT PRIMARY KEY,
    event_name TEXT,
    event_date TEXT,
    venue_id TEXT,
    status TEXT,
    last_updated TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS venue_cache (
    venue_id TEXT PRIMARY KEY,
    name TEXT,
    capacity INTEGER,
    last_updated TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_cache (
    user_id TEXT PRIMARY KEY,
    full_name TEXT,
    email TEXT,
    last_updated TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_tickets_event_id ON tickets(event_id);
CREATE INDEX IF NOT EXISTS idx_tickets_owner_id ON tickets(owner_id);
CREATE INDEX IF NOT EXISTS idx_tickets_seat_id ON tickets(seat_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_ticket_number ON tickets(ticket_number);
CREATE INDEX IF NOT EXISTS idx_tickets_qr_code ON tickets(qr_code);

CREATE INDEX IF NOT EXISTS idx_sales_ticket_id ON sales(ticket_id);
CREATE INDEX IF NOT EXISTS idx_sales_buyer_id ON sales(buyer_id);

CREATE INDEX IF NOT EXISTS idx_validations_ticket_id ON ticket_validations(ticket_id);
CREATE INDEX IF NOT EXISTS idx_validations_validated_at ON ticket_validations(validated_at);