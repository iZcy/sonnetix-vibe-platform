const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Seed event_cache with sample data
    await pool.query(`
      INSERT INTO event_cache (event_id, event_name, event_date, venue_id, status) VALUES
      ($1, 'Rock Concert 2024', '2024-12-31 20:00:00', $2, 'published'),
      ($3, 'Comedy Night', '2024-11-15 19:30:00', $4, 'published')
      ON CONFLICT (event_id) DO NOTHING
    `, [
      uuidv4(),
      uuidv4(),
      uuidv4(),
      uuidv4()
    ]);

    // Seed venue_cache with sample data
    await pool.query(`
      INSERT INTO venue_cache (venue_id, name, capacity) VALUES
      ($1, 'Main Concert Hall', 5000),
      ($2, 'Comedy Club Stage', 200)
      ON CONFLICT (venue_id) DO NOTHING
    `, [
      uuidv4(),
      uuidv4()
    ]);

    // Seed user_cache with sample data
    await pool.query(`
      INSERT INTO user_cache (user_id, full_name, email) VALUES
      ($1, 'John Doe', 'john.doe@example.com'),
      ($2, 'Jane Smith', 'jane.smith@example.com')
      ON CONFLICT (user_id) DO NOTHING
    `, [
      uuidv4(),
      uuidv4()
    ]);

    console.log('✅ Database seeding completed successfully');

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    await pool.end();
    process.exit(1);
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };