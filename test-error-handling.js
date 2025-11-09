// Test script for new error handling
// Run with: node test-error-handling.js

const axios = require('axios');

const API_URL = 'http://localhost:3000';

console.log('🧪 Testing Enhanced Error Handling\n');
console.log('=' .repeat(60));

// Test 1: Validation Error (400)
async function testValidationError() {
  console.log('\n📝 Test 1: Validation Error (Missing Required Fields)');
  console.log('-'.repeat(60));
  
  try {
    await axios.post(`${API_URL}/api/auth/register`, {
      email: 'invalid-email',  // Invalid format
      password: '123',          // Too short
      // Missing: name, username
    });
  } catch (error) {
    console.log('✅ Expected error caught');
    console.log('Status:', error.response.status);
    console.log('Response:', JSON.stringify(error.response.data, null, 2));
  }
}

// Test 2: Field Validation Error
async function testFieldValidation() {
  console.log('\n📝 Test 2: Field Validation (Invalid Format)');
  console.log('-'.repeat(60));
  
  try {
    await axios.post(`${API_URL}/api/auth/register`, {
      name: 'A',                  // Too short (min 2)
      username: 'ab',             // Too short (min 3)
      email: 'invalid',           // Invalid email
      password: '12345',          // Too short (min 6)
    });
  } catch (error) {
    console.log('✅ Expected error caught');
    console.log('Status:', error.response.status);
    console.log('Response:', JSON.stringify(error.response.data, null, 2));
  }
}

// Test 3: Authentication Error (401)
async function testAuthenticationError() {
  console.log('\n📝 Test 3: Authentication Error (Invalid Credentials)');
  console.log('-'.repeat(60));
  
  try {
    await axios.post(`${API_URL}/api/auth/login`, {
      email: 'nonexistent@test.com',
      password: 'wrongpassword'
    });
  } catch (error) {
    console.log('✅ Expected error caught');
    console.log('Status:', error.response.status);
    console.log('Response:', JSON.stringify(error.response.data, null, 2));
  }
}

// Test 4: 404 Not Found
async function testNotFound() {
  console.log('\n📝 Test 4: Not Found Error (Invalid Route)');
  console.log('-'.repeat(60));
  
  try {
    await axios.get(`${API_URL}/api/nonexistent/route`);
  } catch (error) {
    console.log('✅ Expected error caught');
    console.log('Status:', error.response.status);
    console.log('Response:', JSON.stringify(error.response.data, null, 2));
  }
}

// Test 5: Success Response Format
async function testSuccessFormat() {
  console.log('\n📝 Test 5: Success Response Format (Health Check)');
  console.log('-'.repeat(60));
  
  try {
    const response = await axios.get(`${API_URL}/api/health`);
    console.log('✅ Success response');
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    console.log('❌ Unexpected error:', error.message);
  }
}

// Test 6: Register Success (Conflict on duplicate)
async function testConflictError() {
  console.log('\n📝 Test 6: Conflict Error (Duplicate Email)');
  console.log('-'.repeat(60));
  
  const userData = {
    name: 'Test User',
    username: `testuser_${Date.now()}`,
    email: `test_${Date.now()}@example.com`,
    password: 'password123'
  };
  
  try {
    // First registration - should succeed
    console.log('Creating first user...');
    const response1 = await axios.post(`${API_URL}/api/auth/register`, userData);
    console.log('✅ First registration succeeded');
    console.log('User ID:', response1.data.user._id);
    
    // Second registration with same email - should fail
    console.log('\nTrying to register with same email...');
    await axios.post(`${API_URL}/api/auth/register`, {
      ...userData,
      username: `different_${Date.now()}` // Different username
    });
  } catch (error) {
    if (error.response?.status === 409) {
      console.log('✅ Conflict error caught as expected');
      console.log('Status:', error.response.status);
      console.log('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('❌ Unexpected error:', error.message);
    }
  }
}

// Test 7: Club Validation (if user is created)
async function testClubValidation() {
  console.log('\n📝 Test 7: Club Validation Error (Invalid Category)');
  console.log('-'.repeat(60));
  
  try {
    // First, register and login
    const username = `clubtest_${Date.now()}`;
    const registerRes = await axios.post(`${API_URL}/api/auth/register`, {
      name: 'Club Tester',
      username: username,
      email: `${username}@test.com`,
      password: 'password123'
    });
    
    const loginRes = await axios.post(`${API_URL}/api/auth/login`, {
      email: `${username}@test.com`,
      password: 'password123'
    });
    
    const token = loginRes.data.token;
    
    // Try to create club with invalid data
    await axios.post(`${API_URL}/api/clubs`, {
      name: 'AB',              // Too short (min 3)
      description: 'Short',    // Too short (min 10)
      category: 'InvalidCat'   // Invalid category
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ Validation error caught');
      console.log('Status:', error.response.status);
      console.log('Response:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('❌ Unexpected error:', error.message);
    }
  }
}

// Run all tests
async function runAllTests() {
  try {
    await testValidationError();
    await testFieldValidation();
    await testAuthenticationError();
    await testNotFound();
    await testSuccessFormat();
    await testConflictError();
    await testClubValidation();
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ All error handling tests completed!');
    console.log('\nCheck server logs in:');
    console.log('  - logs/error.log (errors only)');
    console.log('  - logs/combined.log (all logs)');
    console.log('\n' + '='.repeat(60));
  } catch (error) {
    console.error('\n❌ Test suite error:', error.message);
  }
}

// Run tests
runAllTests();
