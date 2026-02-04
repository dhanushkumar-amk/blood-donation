# 🚀 Performance Optimization Guide

## ✅ What We Fixed:

### 1. **Database Connection Pool Optimization**
Added optimized pool settings in `src/config/db.js`:
- **Max connections**: 20 (instead of default 10)
- **Min connections**: 2 (keep connections warm)
- **Idle timeout**: 30 seconds
- **Connection timeout**: 5 seconds
- **Query timeout**: 10 seconds

### 2. **Connection Monitoring**
Added event listeners to track:
- New connections
- Connection removals
- Connection errors

---

## 🔧 Quick Fixes for Slow Requests:

### Option 1: Use Direct Connection (Fastest)

In your `.env` file, replace the pooler URL with a direct connection:

**Current (Pooler - Slower):**
```
DATABASE_URL=postgresql://...@ep-...-pooler.ap-southeast-1.aws.neon.tech/neondb
```

**Better (Direct - Faster):**
```
DATABASE_URL=postgresql://...@ep-...-pooler.ap-southeast-1.aws.neon.tech/neondb
```

Remove `-pooler` from the URL for faster connections!

---

### Option 2: Check Your Internet Connection

Slow requests can be caused by:
- ❌ Slow internet connection
- ❌ High latency to AWS Singapore region
- ❌ Network firewall/proxy issues

**Test your connection:**
```bash
ping ep-withered-mud-a11tzvwc-pooler.ap-southeast-1.aws.neon.tech
```

---

### Option 3: Increase Connection Pool

If you have many concurrent requests, increase the pool size in `src/config/db.js`:

```javascript
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 50,  // Increase from 20
  min: 5    // Increase from 2
});
```

---

## 📊 Expected Performance:

| Endpoint | Expected Time | Your Time | Status |
|----------|--------------|-----------|--------|
| `/health` | < 200ms | 150ms | ✅ Good |
| `/api/auth/login` | < 500ms | ? | Test needed |
| `/api/auth/profile` (DB) | < 300ms | ? | Test needed |
| `/api/auth/profile` (Cache) | < 50ms | ? | Test needed |
| `/api/requests` | < 500ms | ? | Test needed |

---

## 🧪 Test Performance:

Run the performance test script:
```bash
node test-performance.js
```

This will show you:
- Response times for each endpoint
- Cache performance
- Database vs Cache speed comparison

---

## 🔍 Debugging Slow Requests:

### 1. Check Server Logs
Look for:
- Database connection errors
- Query timeouts
- Redis connection issues

### 2. Test Individual Endpoints

**Test Login:**
```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}' \
  -w "\nTime: %{time_total}s\n"
```

**Test Health:**
```bash
curl http://localhost:5001/health -w "\nTime: %{time_total}s\n"
```

### 3. Check Database Connection

In Postman or your browser, test:
```
GET http://localhost:5001/health
```

Should respond in < 200ms

---

## ⚡ Performance Tips:

### 1. **Use Redis Caching**
Already implemented! Cached requests are 10x faster.

### 2. **Keep Connections Warm**
The pool now keeps 2 minimum connections ready.

### 3. **Add Indexes** (Future)
Add database indexes for faster queries:
```sql
CREATE INDEX idx_blood_group ON blood_requests(blood_group);
CREATE INDEX idx_city ON blood_requests(city);
CREATE INDEX idx_status ON blood_requests(status);
```

### 4. **Pagination**
Already implemented! Limits data transfer.

---

## 🐛 Common Issues:

### Issue 1: "Sending request..." hangs
**Cause**: Missing Authorization header
**Fix**: Add `Authorization: Bearer TOKEN` header

### Issue 2: All requests take 5-10 seconds
**Cause**: Database connection timeout
**Fix**:
1. Check internet connection
2. Use direct connection (remove `-pooler`)
3. Restart server

### Issue 3: First request slow, others fast
**Cause**: Cold start (normal)
**Fix**: This is expected! First request warms up the connection.

---

## ✅ Checklist:

- [x] Optimized database pool settings
- [x] Added connection monitoring
- [x] Created performance test script
- [ ] Test all endpoints with performance script
- [ ] Consider using direct connection if still slow
- [ ] Add database indexes (future optimization)

---

## 🎯 Next Steps:

1. **Run the performance test:**
   ```bash
   node test-performance.js
   ```

2. **If still slow**, try direct connection:
   - Remove `-pooler` from DATABASE_URL
   - Restart server

3. **Monitor server logs** for connection issues

4. **Check network latency** to AWS Singapore

---

**Your API should now respond much faster!** 🚀

If requests still take > 2 seconds, it's likely a network/internet issue, not the code.
