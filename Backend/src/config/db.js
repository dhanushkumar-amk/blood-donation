import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Optimize connection string - use direct connection for better performance
let connectionString = process.env.DATABASE_URL;

// Remove -pooler suffix for faster direct connection
if (connectionString && connectionString.includes('-pooler')) {
  connectionString = connectionString.replace('-pooler', '');
  console.log('⚡ Using direct database connection for better performance');
}

// Create a connection pool to Neon PostgreSQL with optimized settings
const pool = new Pool({
  connectionString: connectionString,
  ssl: {
    rejectUnauthorized: false
  },
  // Performance optimizations
  max: 10,                    // Reduced for direct connection
  min: 1,                     // Minimum connections
  idleTimeoutMillis: 30000,   // Close idle clients after 30 seconds
  connectionTimeoutMillis: 3000, // Faster timeout
  query_timeout: 10000,       // Query timeout after 10 seconds
  statement_timeout: 10000    // Statement timeout after 10 seconds
});

// Pool error handling (only for critical errors)
pool.on('error', (err) => {
  console.error('❌ Database pool error:', err.message);
});



// Test database connection
export const connectDB = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Connected to Neon PostgreSQL Database');

    // Test query
    const result = await client.query('SELECT NOW()');
    console.log('📅 Database time:', result.rows[0].now);

    client.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    return false;
  }
};

// Initialize database tables
export const initDB = async () => {
  try {
    const client = await pool.connect();

    // 1. Create users table with extended fields
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        blood_group VARCHAR(5),
        date_of_birth DATE,
        gender VARCHAR(10),
        weight DECIMAL(5,2),
        address TEXT,
        city VARCHAR(50),
        state VARCHAR(50),
        pincode VARCHAR(10),
        latitude DECIMAL(10,8),
        longitude DECIMAL(11,8),
        role VARCHAR(20) DEFAULT 'donor', -- 'donor', 'hospital', 'admin'
        reward_points INTEGER DEFAULT 0,
        is_verified BOOLEAN DEFAULT false, -- For hospital license verification
        license_number VARCHAR(50), -- For hospitals
        is_donor BOOLEAN DEFAULT false,
        is_recipient BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Create blood_requests table (SOS Requests)
    await client.query(`
      CREATE TABLE IF NOT EXISTS blood_requests (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        blood_group VARCHAR(5) NOT NULL,
        units_needed INTEGER NOT NULL,
        hospital_name VARCHAR(200) NOT NULL,
        hospital_address TEXT NOT NULL,
        city VARCHAR(50) NOT NULL,
        state VARCHAR(50) NOT NULL,
        latitude DECIMAL(10,8),
        longitude DECIMAL(11,8),
        urgency VARCHAR(20) DEFAULT 'routine', -- 'critical', 'urgent', 'routine'
        contact_number VARCHAR(20) NOT NULL,
        additional_info TEXT,
        status VARCHAR(20) DEFAULT 'active', -- 'active', 'fulfilled', 'completed', 'cancelled'
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. Create donation_slots table (Crowd Control)
    await client.query(`
      CREATE TABLE IF NOT EXISTS donation_slots (
        id SERIAL PRIMARY KEY,
        request_id INTEGER REFERENCES blood_requests(id) ON DELETE CASCADE,
        start_time TIMESTAMP NOT NULL,
        end_time TIMESTAMP NOT NULL,
        max_capacity INTEGER DEFAULT 5,
        current_bookings INTEGER DEFAULT 0,
        status VARCHAR(20) DEFAULT 'open', -- 'open', 'full', 'expired'
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 4. Create bookings table (Slot Reservations)
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        slot_id INTEGER REFERENCES donation_slots(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'confirmed', -- 'confirmed', 'completed', 'no_show', 'cancelled'
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, slot_id)
      )
    `);

    // 5. Create blood_stock table (Hospital Dashboard)
    await client.query(`
      CREATE TABLE IF NOT EXISTS blood_stock (
        id SERIAL PRIMARY KEY,
        hospital_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        blood_group VARCHAR(5) NOT NULL,
        current_units INTEGER DEFAULT 0,
        min_threshold INTEGER DEFAULT 10,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(hospital_id, blood_group)
      )
    `);

    // 6. Create donations table (History & Logistics)
    await client.query(`
      CREATE TABLE IF NOT EXISTS donations (
        id SERIAL PRIMARY KEY,
        donor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        request_id INTEGER REFERENCES blood_requests(id) ON DELETE SET NULL,
        donation_date DATE NOT NULL,
        units_donated INTEGER NOT NULL,
        hospital_name VARCHAR(200),
        reward_points_earned INTEGER DEFAULT 0,
        status VARCHAR(20) DEFAULT 'completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 7. Create notifications table
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50), -- 'sos_alert', 'booking_confirm', 'stock_low'
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 8. Create blood_compatibility view (or just logic in code)
    // We will handle compatibility matrix in the Matching Logic controller.

    console.log('✅ Advanced Database tables initialized successfully');
    client.release();
  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
  }
};

// Export the pool for queries
export default pool;
