// Test script for Club & Event Creation
// Run with: node test-club-event.js

const axios = require('axios');

const API_URL = 'http://localhost:3000';

// You'll need to replace this with a valid JWT token from your login
const AUTH_TOKEN = 'YOUR_JWT_TOKEN_HERE';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Authorization': `Bearer ${AUTH_TOKEN}`,
    'Content-Type': 'application/json'
  }
});

// Test 1: Create Club with valid data
async function testCreateClubSuccess() {
  console.log('\n=== Test 1: Create Club (Success) ===');
  try {
    const response = await api.post('/api/clubs', {
      name: `Test Club ${Date.now()}`, // Unique name
      description: 'This is a test club for debugging purposes',
      category: 'technology' // lowercase
    });
    console.log('✅ Success:', response.status);
    console.log('Club ID:', response.data._id);
    console.log('Club Name:', response.data.name);
    console.log('Category:', response.data.category);
    return response.data._id; // Return club ID for next test
  } catch (error) {
    console.error('❌ Error:', error.response?.status, error.response?.data);
  }
}

// Test 2: Create Club with invalid category
async function testCreateClubInvalidCategory() {
  console.log('\n=== Test 2: Create Club (Invalid Category) ===');
  try {
    const response = await api.post('/api/clubs', {
      name: `Invalid Club ${Date.now()}`,
      description: 'This should fail',
      category: 'InvalidCategory' // Should be rejected
    });
    console.log('❌ Should have failed but got:', response.status);
  } catch (error) {
    console.log('✅ Expected error:', error.response?.status);
    console.log('Error message:', error.response?.data?.message);
    console.log('Valid categories:', error.response?.data?.validCategories);
  }
}

// Test 3: Create Club with missing fields
async function testCreateClubMissingFields() {
  console.log('\n=== Test 3: Create Club (Missing Fields) ===');
  try {
    const response = await api.post('/api/clubs', {
      name: 'Incomplete Club',
      // Missing description and category
    });
    console.log('❌ Should have failed but got:', response.status);
  } catch (error) {
    console.log('✅ Expected error:', error.response?.status);
    console.log('Error message:', error.response?.data?.message);
    console.log('Received fields:', error.response?.data?.received);
  }
}

// Test 4: Create Club with capitalized category (should be normalized)
async function testCreateClubCapitalizedCategory() {
  console.log('\n=== Test 4: Create Club (Capitalized Category - Should Normalize) ===');
  try {
    const response = await api.post('/api/clubs', {
      name: `Cap Test Club ${Date.now()}`,
      description: 'Testing category normalization',
      category: 'Technology' // Capitalized, should be normalized to lowercase
    });
    console.log('✅ Success:', response.status);
    console.log('Category stored as:', response.data.category); // Should be 'technology'
    return response.data._id;
  } catch (error) {
    console.error('❌ Error:', error.response?.status, error.response?.data);
  }
}

// Test 5: Create Event for a club
async function testCreateEvent(clubId) {
  console.log('\n=== Test 5: Create Event (Success) ===');
  if (!clubId) {
    console.log('⚠️  Skipping - no club ID provided');
    return;
  }

  try {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 7); // 7 days from now

    const response = await api.post(`/api/clubs/${clubId}/events`, {
      title: 'Test Hackathon',
      description: 'Annual coding competition',
      date: futureDate.toISOString(),
      location: 'Main Auditorium'
    });
    console.log('✅ Success:', response.status);
    console.log('Event title:', response.data.event?.title);
    console.log('Total events in club:', response.data.club?.events?.length);
  } catch (error) {
    console.error('❌ Error:', error.response?.status, error.response?.data);
  }
}

// Test 6: Create Event with past date
async function testCreateEventPastDate(clubId) {
  console.log('\n=== Test 6: Create Event (Past Date - Should Fail) ===');
  if (!clubId) {
    console.log('⚠️  Skipping - no club ID provided');
    return;
  }

  try {
    const pastDate = new Date('2020-01-01');

    const response = await api.post(`/api/clubs/${clubId}/events`, {
      title: 'Past Event',
      description: 'This should fail',
      date: pastDate.toISOString(),
      location: 'Nowhere'
    });
    console.log('❌ Should have failed but got:', response.status);
  } catch (error) {
    console.log('✅ Expected error:', error.response?.status);
    console.log('Error message:', error.response?.data?.message);
  }
}

// Test 7: Create Event with missing required fields
async function testCreateEventMissingFields(clubId) {
  console.log('\n=== Test 7: Create Event (Missing Fields) ===');
  if (!clubId) {
    console.log('⚠️  Skipping - no club ID provided');
    return;
  }

  try {
    const response = await api.post(`/api/clubs/${clubId}/events`, {
      title: 'Incomplete Event',
      // Missing date (required)
      description: 'This should fail'
    });
    console.log('❌ Should have failed but got:', response.status);
  } catch (error) {
    console.log('✅ Expected error:', error.response?.status);
    console.log('Error message:', error.response?.data?.message);
    console.log('Received fields:', error.response?.data?.received);
  }
}

// Run all tests
async function runAllTests() {
  console.log('🧪 Starting Club & Event Creation Tests...');
  console.log('====================================');

  if (AUTH_TOKEN === 'YOUR_JWT_TOKEN_HERE') {
    console.error('\n❌ ERROR: Please set a valid JWT token in the AUTH_TOKEN variable');
    console.log('\nTo get a token:');
    console.log('1. Login to the app in your browser');
    console.log('2. Open browser DevTools (F12)');
    console.log('3. Go to Application > Local Storage');
    console.log('4. Copy the "token" value');
    console.log('5. Replace YOUR_JWT_TOKEN_HERE with your token');
    return;
  }

  try {
    // Test club creation
    const clubId1 = await testCreateClubSuccess();
    await testCreateClubInvalidCategory();
    await testCreateClubMissingFields();
    const clubId2 = await testCreateClubCapitalizedCategory();

    // Test event creation (use first club)
    const clubIdForEvents = clubId1 || clubId2;
    if (clubIdForEvents) {
      await testCreateEvent(clubIdForEvents);
      await testCreateEventPastDate(clubIdForEvents);
      await testCreateEventMissingFields(clubIdForEvents);
    } else {
      console.log('\n⚠️  No club created successfully - skipping event tests');
    }

    console.log('\n====================================');
    console.log('✅ All tests completed!');
    console.log('\nCheck the console logs above for results.');
    console.log('Also check your backend terminal for detailed server logs (📥, 💾, ✅, ❌)');
  } catch (error) {
    console.error('\n❌ Test suite error:', error.message);
  }
}

// Run tests
runAllTests();
