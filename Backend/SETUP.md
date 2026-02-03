# Blood Donation Backend Setup Guide

## Neon PostgreSQL Setup (No Prisma)

### 1. Create Neon Account & Database
1. Go to [Neon Console](https://console.neon.tech)
2. Sign up or log in
3. Click "Create Project"
4. Choose a project name (e.g., "blood-donation")
5. Select a region close to you
6. Click "Create Project"

### 2. Get Your Connection String
1. In your Neon dashboard, click on your project
2. Go to "Connection Details"
3. Copy the connection string (it looks like):
   ```
   postgresql://username:password@ep-xxx-xxx.region.aws.neon.tech/dbname?sslmode=require
   ```

### 3. Update Your .env File
1. Open `Backend/.env`
2. Replace the `DATABASE_URL` with your Neon connection string:
   ```env
   DATABASE_URL=postgresql://your-actual-connection-string-here
   ```

### 4. Initialize Database Schema
1. Go to Neon Console → SQL Editor
2. Copy the contents of `src/config/schema.sql`
3. Paste and run it in the SQL Editor
4. This will create all tables, indexes, and triggers

### 5. Test Your Connection
1. Make sure your server is running: `npm run dev`
2. Visit: `http://localhost:5001/health`
3. You should see:
   ```json
   {
     "status": "OK",
     "database": {
       "connected": true,
       "serverTime": "2026-02-03T..."
     }
   }
   ```

## Database Usage (Without Prisma)

### Using the query helper:
```javascript
import { query } from './config/database.js';

// Simple query
const result = await query('SELECT * FROM users WHERE email = $1', ['user@example.com']);

// Insert
const newUser = await query(
  'INSERT INTO users (email, password, full_name) VALUES ($1, $2, $3) RETURNING *',
  ['user@example.com', 'hashedPassword', 'John Doe']
);
```

### Using transactions:
```javascript
import { getClient } from './config/database.js';

const client = await getClient();
try {
  await client.query('BEGIN');
  await client.query('INSERT INTO users ...');
  await client.query('INSERT INTO donations ...');
  await client.query('COMMIT');
} catch (e) {
  await client.query('ROLLBACK');
  throw e;
} finally {
  client.release();
}
```

## Project Structure
```
Backend/
├── src/
│   ├── config/
│   │   ├── database.js      # Neon PostgreSQL connection
│   │   └── schema.sql       # Database schema
│   ├── controllers/         # Route handlers
│   ├── middlewares/         # Auth, validation, etc.
│   ├── models/              # Database query functions
│   ├── routes/              # API routes
│   ├── utils/               # Helper functions
│   └── server.js            # Main server file
├── .env                     # Environment variables
└── package.json
```

## Available Scripts
- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server

## Next Steps
1. ✅ Set up Neon database
2. ✅ Update DATABASE_URL in .env
3. ✅ Run schema.sql in Neon console
4. ✅ Test /health endpoint
5. Create controllers and routes for your features
6. Add authentication middleware
7. Build your API endpoints
