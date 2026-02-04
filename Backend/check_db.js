import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: 'postgresql://neondb_owner:npg_rSIAhU8xWF4Q@ep-withered-mud-a11tzvwc.ap-southeast-1.aws.neon.tech/neondb?sslmode=require',
  ssl: { rejectUnauthorized: false }
});

async function checkStock() {
  try {
    console.log('--- USERS ---');
    const users = await pool.query('SELECT id, name, email, role FROM users');
    console.log(JSON.stringify(users.rows, null, 2));

    console.log('\n--- BLOOD STOCK ---');
    const stock = await pool.query('SELECT * FROM blood_stock');
    console.log(JSON.stringify(stock.rows, null, 2));

    console.log('\n--- DONATIONS ---');
    const donations = await pool.query('SELECT * FROM donations');
    console.log(JSON.stringify(donations.rows, null, 2));

    await pool.end();
  } catch (err) {
    console.error(err);
  }
}

checkStock();
