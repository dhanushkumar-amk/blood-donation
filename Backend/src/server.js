// Import packages
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, initDB } from './config/db.js';
import { connectRedis } from './config/redis.js';
import { createServer } from 'http';
import { initSocket } from './socket.js';
import authRoutes from './routes/authRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import donorRoutes from './routes/donorRoutes.js';
import volunteerRoutes from './routes/volunteerRoutes.js';
import donationRoutes from './routes/donationRoutes.js';
import stockRoutes from './routes/stockRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';



// Load .env file
dotenv.config();

// Create app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const httpServer = createServer(app);
initSocket(httpServer);

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Blood Donation API is running!',
    version: '2.0.0',
    status: 'active'
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    database: 'connected',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/bookings', bookingRoutes);


// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  console.error('Stack:', err.stack); // Add stack trace
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server and connect to database
const startServer = async () => {
  try {
    // Connect to database
    await connectDB();

    // Initialize database tables
    await initDB();

    // Connect to Redis (optional - will continue without it)
    await connectRedis();


    // Start HTTP server instead of express app
    httpServer.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 Client URL: ${process.env.CLIENT_URL}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
