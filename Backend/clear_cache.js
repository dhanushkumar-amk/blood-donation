import { deleteCache } from './src/config/redis.js';
import dotenv from 'dotenv';
dotenv.config();

async function clearCache() {
  try {
    // Clear stock cache for all users (or just user 4)
    // For simplicity, we can't easily list all keys with Upstash REST without scan which might be restricted
    // But we know the key pattern "stock:hospital:*"

    // Let's just try to delete the one for user 4
    await deleteCache('stock:hospital:4');
    console.log('✅ Cache cleared for hospital 4');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

clearCache();
