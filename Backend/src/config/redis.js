import { Redis } from '@upstash/redis';

// Create Redis client
let redis = null;

// Initialize Redis connection
export const connectRedis = async () => {
  try {
    // Check if Redis credentials are provided
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      console.log('⚠️  Redis credentials not found in .env file');
      console.log('💡 Redis features will be disabled. See UPSTASH_SETUP.md for setup instructions.');
      return null;
    }

    // Create Redis client
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });

    // Test connection
    await redis.ping();
    console.log('✅ Connected to Upstash Redis');

    return redis;
  } catch (error) {
    console.error('❌ Redis connection error:', error.message);
    console.log('💡 Continuing without Redis. See UPSTASH_SETUP.md for setup instructions.');
    return null;
  }
};

// Get Redis client
export const getRedis = () => {
  return redis;
};

// Redis helper functions with timeout protection

// Helper function to add timeout to Redis operations
const withTimeout = async (promise, timeoutMs = 2000) => {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Redis operation timeout')), timeoutMs)
  );

  try {
    return await Promise.race([promise, timeout]);
  } catch (error) {
    console.error('Redis operation failed:', error.message);
    return null;
  }
};

// Set value with expiration (in seconds)
export const setCache = async (key, value, expirationSeconds = 3600) => {
  if (!redis) return null;
  try {
    const result = await withTimeout(
      redis.set(key, JSON.stringify(value), { ex: expirationSeconds }),
      1000 // 1 second timeout
    );
    return result !== null;
  } catch (error) {
    console.error('Redis set error:', error.message);
    return false;
  }
};

// Get value
export const getCache = async (key) => {
  if (!redis) return null;
  try {
    const value = await withTimeout(
      redis.get(key),
      1000 // 1 second timeout
    );

    if (!value) return null;

    // Safely parse JSON
    try {
      return JSON.parse(value);
    } catch (parseError) {
      console.error('Redis JSON parse error for key:', key);
      return null;
    }
  } catch (error) {
    console.error('Redis get error:', error.message);
    return null;
  }
};

// Delete value
export const deleteCache = async (key) => {
  if (!redis) return null;
  try {
    await withTimeout(redis.del(key), 500);
    return true;
  } catch (error) {
    console.error('Redis delete error:', error.message);
    return false;
  }
};

// Check if key exists
export const existsCache = async (key) => {
  if (!redis) return false;
  try {
    const exists = await withTimeout(redis.exists(key), 500);
    return exists === 1;
  } catch (error) {
    console.error('Redis exists error:', error.message);
    return false;
  }
};

// Set value with no expiration
export const setPermanent = async (key, value) => {
  if (!redis) return null;
  try {
    await withTimeout(redis.set(key, JSON.stringify(value)), 1000);
    return true;
  } catch (error) {
    console.error('Redis set permanent error:', error.message);
    return false;
  }
};

// Increment counter
export const incrementCounter = async (key) => {
  if (!redis) return null;
  try {
    const count = await withTimeout(redis.incr(key), 500);
    return count;
  } catch (error) {
    console.error('Redis increment error:', error.message);
    return null;
  }
};

// Set expiration on existing key
export const setExpiration = async (key, seconds) => {
  if (!redis) return null;
  try {
    await withTimeout(redis.expire(key, seconds), 500);
    return true;
  } catch (error) {
    console.error('Redis expire error:', error.message);
    return false;
  }
};

export default redis;
