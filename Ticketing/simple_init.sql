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