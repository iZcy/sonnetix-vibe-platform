const fs = require('fs');
const path = require('path');
const pool = require('../config/database');

async function loadDemoData() {
  try {
    console.log('🎯 Loading demo data for SonneTix Ticketing Service...');

    const demoSqlPath = path.join(__dirname, '../../demo-data-user-friendly.sql');
    const demoSql = fs.readFileSync(demoSqlPath, 'utf8');

    // Split SQL statements and execute them
    const statements = demoSql
      .split(';')
      .map(stmt => stmt.trim().replace(/\n/g, ' ').replace(/\s+/g, ' '))
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`📝 Executing ${statements.length} SQL statements...`);

    for (const statement of statements) {
      try {
        await pool.query(statement);
      } catch (error) {
        if (!error.message.includes('UNIQUE constraint failed')) {
          console.warn(`⚠️  Warning executing statement: ${error.message}`);
        }
      }
    }

    // Verify data loaded
    const ticketCount = await pool.query('SELECT COUNT(*) as count FROM tickets');
    const eventCount = await pool.query('SELECT COUNT(*) as count FROM event_cache');
    const salesCount = await pool.query('SELECT COUNT(*) as count FROM sales');

    console.log('✅ Demo data loaded successfully!');
    console.log(`📊 Statistics:`);
    console.log(`   - Events: ${eventCount.rows[0].count}`);
    console.log(`   - Tickets: ${ticketCount.rows[0].count}`);
    console.log(`   - Sales: ${salesCount.rows[0].count}`);

    return {
      success: true,
      data: {
        events: parseInt(eventCount.rows[0].count),
        tickets: parseInt(ticketCount.rows[0].count),
        sales: parseInt(salesCount.rows[0].count)
      }
    };

  } catch (error) {
    console.error('❌ Failed to load demo data:', error);
    throw error;
  }
}

if (require.main === module) {
  loadDemoData()
    .then(() => {
      console.log('🎉 Demo data loading completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Demo data loading failed:', error);
      process.exit(1);
    });
}

module.exports = { loadDemoData };