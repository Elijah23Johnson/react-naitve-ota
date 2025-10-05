const request = require('supertest');
const app = require('./src/server');

// Test the API endpoints
async function testEndpoints() {
  console.log('Testing API endpoints...\n');

  try {
    // Test health endpoint
    console.log('1. Testing health endpoint...');
    const healthResponse = await request(app)
      .get('/api/health');
    console.log('Health status:', healthResponse.status);
    console.log('Health response:', healthResponse.body);
    console.log('');

    // Test check update endpoint
    console.log('2. Testing check update endpoint...');
    const checkResponse = await request(app)
      .get('/api/check-update')
      .query({ version: '1.0.0', platform: 'ios' });
    console.log('Check update status:', checkResponse.status);
    console.log('Check update response:', checkResponse.body);
    console.log('');

    // Test download endpoint (should return 404 since no bundles exist)
    console.log('3. Testing download endpoint...');
    const downloadResponse = await request(app)
      .get('/api/download/1.0.1')
      .query({ platform: 'ios' });
    console.log('Download status:', downloadResponse.status);
    console.log('Download response:', downloadResponse.body);
    console.log('');

    console.log('✅ All endpoint tests completed!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the tests
testEndpoints();
