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

    // Create users table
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
        address TEXT,
        city VARCHAR(50),
        state VARCHAR(50),
        pincode VARCHAR(10),
        is_donor BOOLEAN DEFAULT false,
        is_recipient BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create blood_requests table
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
        urgency VARCHAR(20) DEFAULT 'normal',
        contact_number VARCHAR(20) NOT NULL,
        additional_info TEXT,
        status VARCHAR(20) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create donations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS donations (
        id SERIAL PRIMARY KEY,
        donor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        request_id INTEGER REFERENCES blood_requests(id) ON DELETE SET NULL,
        donation_date DATE NOT NULL,
        units_donated INTEGER NOT NULL,
        hospital_name VARCHAR(200),
        status VARCHAR(20) DEFAULT 'completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create volunteers table to track interest
    await client.query(`
      CREATE TABLE IF NOT EXISTS volunteers (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        request_id INTEGER REFERENCES blood_requests(id) ON DELETE CASCADE,
        message TEXT,
        status VARCHAR(20) DEFAULT 'interested',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, request_id)
      )
    `);

    console.log('✅ Database tables initialized successfully');
    client.release();
  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
  }
};

// Export the pool for queries
export default pool;
