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

// Redis helper functions

// Set value with expiration (in seconds)
export const setCache = async (key, value, expirationSeconds = 3600) => {
  if (!redis) return null;
  try {
    await redis.set(key, JSON.stringify(value), { ex: expirationSeconds });
    return true;
  } catch (error) {
    console.error('Redis set error:', error.message);
    return false;
  }
};

// Get value
export const getCache = async (key) => {
  if (!redis) return null;
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Redis get error:', error.message);
    return null;
  }
};

// Delete value
export const deleteCache = async (key) => {
  if (!redis) return null;
  try {
    await redis.del(key);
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
    const exists = await redis.exists(key);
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
    await redis.set(key, JSON.stringify(value));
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
    const count = await redis.incr(key);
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
    await redis.expire(key, seconds);
    return true;
  } catch (error) {
    console.error('Redis expire error:', error.message);
    return false;
  }
};

export default redis;
