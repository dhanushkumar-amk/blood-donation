// Quick performance test for API endpoints
import http from 'http';

const BASE_URL = 'http://localhost:5001';

// Test endpoint performance
async function testEndpoint(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const options = {
      hostname: 'localhost',
      port: 5001,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        const endTime = Date.now();
        const duration = endTime - startTime;

        resolve({
          status: res.statusCode,
          duration: duration,
          data: JSON.parse(responseData)
        });
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Run performance tests
async function runTests() {
  console.log('🧪 Starting Performance Tests...\n');

  try {
    // Test 1: Health Check
    console.log('1️⃣ Testing Health Endpoint...');
    const healthTest = await testEndpoint('GET', '/health');
    console.log(`   ✅ Status: ${healthTest.status}`);
    console.log(`   ⏱️  Duration: ${healthTest.duration}ms\n`);

    // Test 2: Root Endpoint
    console.log('2️⃣ Testing Root Endpoint...');
    const rootTest = await testEndpoint('GET', '/');
    console.log(`   ✅ Status: ${rootTest.status}`);
    console.log(`   ⏱️  Duration: ${rootTest.duration}ms\n`);

    // Test 3: Login (to get token)
    console.log('3️⃣ Testing Login Endpoint...');
    const loginTest = await testEndpoint('POST', '/api/auth/login', {
      email: 'test@example.com',
      password: 'test123'
    });
    console.log(`   ✅ Status: ${loginTest.status}`);
    console.log(`   ⏱️  Duration: ${loginTest.duration}ms`);

    if (loginTest.status === 200) {
      const token = loginTest.data.data.token;
      console.log(`   🔑 Token received\n`);

      // Test 4: Get Profile (with cache)
      console.log('4️⃣ Testing Profile Endpoint (1st call - DB)...');
      const profileTest1 = await testEndpoint('GET', '/api/auth/profile', null, token);
      console.log(`   ✅ Status: ${profileTest1.status}`);
      console.log(`   ⏱️  Duration: ${profileTest1.duration}ms`);
      console.log(`   💾 Cached: ${profileTest1.data.cached}\n`);

      // Test 5: Get Profile again (should be cached)
      console.log('5️⃣ Testing Profile Endpoint (2nd call - Cache)...');
      const profileTest2 = await testEndpoint('GET', '/api/auth/profile', null, token);
      console.log(`   ✅ Status: ${profileTest2.status}`);
      console.log(`   ⏱️  Duration: ${profileTest2.duration}ms`);
      console.log(`   💾 Cached: ${profileTest2.data.cached}`);
      console.log(`   🚀 Speed improvement: ${Math.round((profileTest1.duration / profileTest2.duration) * 100) / 100}x faster!\n`);

      // Test 6: Get Blood Requests
      console.log('6️⃣ Testing Blood Requests Endpoint...');
      const requestsTest = await testEndpoint('GET', '/api/requests');
      console.log(`   ✅ Status: ${requestsTest.status}`);
      console.log(`   ⏱️  Duration: ${requestsTest.duration}ms\n`);

    } else {
      console.log(`   ⚠️  Login failed. Create a user first!\n`);
    }

    console.log('✅ Performance Tests Complete!\n');
    console.log('📊 Summary:');
    console.log('   - All endpoints should respond in < 1000ms');
    console.log('   - Cached endpoints should be < 100ms');
    console.log('   - If any endpoint takes > 2000ms, there\'s an issue\n');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the tests
runTests();
