const { Pool } = require('pg');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

let db;

if (process.env.USE_SQLITE === 'true') {
  // SQLite configuration
  const dbPath = process.env.SQLITE_PATH || './tickets.db';
  const Database = sqlite3.Database;

  const sqlite = new Database(dbPath, (err) => {
    if (err) {
      console.error('SQLite connection error:', err.message);
      process.exit(1);
    }
    console.log('Connected to SQLite database');
  });

  // Wrapper to make SQLite work like pg Pool
  db = {
    query: (text, params = []) => {
      return new Promise((resolve, reject) => {
        if (text.trim().toUpperCase().startsWith('SELECT')) {
          sqlite.all(text, params, (err, rows) => {
            if (err) reject(err);
            else resolve({ rows });
          });
        } else {
          sqlite.run(text, params, function(err) {
            if (err) reject(err);
            else resolve({ rows: [], rowCount: this.changes });
          });
        }
      });
    },
    end: () => {
      return new Promise((resolve) => {
        sqlite.close(resolve);
      });
    }
  };
} else {
  // PostgreSQL configuration
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'tickets_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
    process.exit(-1);
  });

  db = pool;
}

module.exports = db;