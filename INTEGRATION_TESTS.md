# Integration Tests Documentation

## Overview

This document describes the comprehensive integration test suite for CuBuzz backend API. The tests cover critical user workflows including post uploads with images, profile editing with avatars, and club creation/management.

## Test Structure

```
tests/
├── helpers/
│   ├── mockS3.js           # S3 mocking utilities
│   └── performance.js       # Performance validation helpers
├── integration/
│   ├── postUpload.test.js    # Post creation with image uploads
│   ├── profileEdit.test.js   # Profile updates with avatar uploads
│   └── clubCreation.test.js  # Club creation and listing
├── testDbSetup.js           # MongoDB memory server setup
└── ... (other test files)
```

## Test Coverage

### 1. Post Upload with Image (`postUpload.test.js`)

**Endpoint:** `POST /api/posts`

**Test Cases:**
- ✅ Create post with image upload → expect 201 and imageUrl returned
- ✅ Create text-only post (no image)
- ✅ Create post with mentions
- ✅ Reject post without content
- ✅ Reject post with content > 5000 characters
- ✅ Reject invalid image formats
- ✅ Handle multiple posts in sequence
- ✅ Include author details in response
- ✅ Validate default visibility settings
- ✅ Support private visibility
- ✅ Require authentication
- ✅ Performance benchmark: 10 posts < 500ms average
- ✅ Retrieve created posts in feed
- ✅ Retrieve specific post by ID

**What is Tested:**
- Multipart/form-data handling
- Image file uploads (mocked S3)
- Post validation (content length, required fields)
- Database persistence
- Response format consistency
- Performance (< 500ms per request)
- Authentication requirements

**Example Test:**
```javascript
test('should create post with image upload and return 201 with imageUrl', async () => {
  const response = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${authToken}`)
    .field('contentText', 'Check out this amazing photo! 📸')
    .field('hashtags', JSON.stringify(['photography', 'cubuzz']))
    .attach('image', testImageBuffer, 'test-photo.jpg');

  expect(response.status).toBe(201);
  expect(response.body.imageUrl).toBeDefined();
  expect(response.body.imageUrl).toContain('https://');
  
  // Verify in database
  const savedPost = await postDAL.getPostById(response.body._id);
  expect(savedPost.imageUrl).toBe(response.body.imageUrl);
});
```

---

### 2. Profile Edit with Avatar (`profileEdit.test.js`)

**Endpoints:**
- `PUT /api/users/profile` - Update profile info
- `PUT /api/users/avatar` - Upload avatar image

**Test Cases:**

**Profile Update:**
- ✅ Update bio and name → expect 200
- ✅ Update department
- ✅ Update interests array
- ✅ Update multiple fields at once
- ✅ Reject bio > 500 characters
- ✅ Reject name < 2 characters
- ✅ Reject interests > 20 items
- ✅ Require authentication

**Avatar Upload:**
- ✅ Upload avatar → expect 200 with avatarUrl
- ✅ Replace existing avatar
- ✅ Reject non-image files
- ✅ Require authentication

**Combined Workflow:**
- ✅ Update profile info + avatar in sequence
- ✅ Fetch complete profile after updates
- ✅ Performance benchmark: 10 updates < 500ms average

**What is Tested:**
- Profile field validation
- File upload handling (avatar)
- Database updates
- S3 upload mocking
- Response time validation
- Complete user profile workflow

**Example Test:**
```javascript
test('should update user bio and return 200', async () => {
  const newBio = 'This is my updated bio! 🎉';

  const response = await request(app)
    .put('/api/users/profile')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ bio: newBio, name: 'Updated Name' });

  expect(response.status).toBe(200);
  expect(response.body.bio).toBe(newBio);

  // Verify in database
  const updatedUser = await userDAL.getUserById(testUser._id);
  expect(updatedUser.bio).toBe(newBio);
});
```

---

### 3. Club Creation (`clubCreation.test.js`)

**Endpoints:**
- `POST /api/clubs` - Create club
- `GET /api/clubs` - List all clubs
- `GET /api/clubs/:id` - Get specific club
- `GET /api/clubs/my` - Get my clubs

**Test Cases:**

**Club Creation:**
- ✅ Create club → expect 201 with club data
- ✅ Create clubs in all valid categories (7 categories)
- ✅ Normalize uppercase category to lowercase
- ✅ Reject invalid category
- ✅ Reject name < 3 or > 100 characters
- ✅ Reject description < 10 or > 2000 characters
- ✅ Require authentication
- ✅ Create multiple clubs by same user

**Club Listing:**
- ✅ Retrieve created club in clubs list
- ✅ Retrieve clubs from multiple users
- ✅ Filter clubs by category
- ✅ Return empty array when no clubs exist
- ✅ Require authentication

**Club Details:**
- ✅ Retrieve specific club by ID
- ✅ Return 404 for non-existent club
- ✅ Get clubs created by current user

**Performance:**
- ✅ Create 10 clubs < 500ms average
- ✅ List clubs efficiently (5 requests < 500ms average)

**Complete Workflow:**
- ✅ Create club → List clubs → Get specific club (all < 500ms)

**What is Tested:**
- Club validation (name, description, category)
- Category enum normalization
- Database persistence
- Multi-user scenarios
- Filtering and pagination
- Response time validation
- Complete club management workflow

**Example Test:**
```javascript
test('should create club and return 201 with club data', async () => {
  const response = await request(app)
    .post('/api/clubs')
    .set('Authorization', `Bearer ${authToken}`)
    .send({
      name: 'CuBuzz Tech Club',
      description: 'A community for tech enthusiasts',
      category: 'technology'
    });

  expect(response.status).toBe(201);
  expect(response.body.name).toBe('CuBuzz Tech Club');
  expect(response.body.creator._id).toBe(testUser._id.toString());

  // Verify club appears in list
  const listResponse = await request(app)
    .get('/api/clubs')
    .set('Authorization', `Bearer ${authToken}`);

  const foundClub = listResponse.body.clubs.find(c => c._id === response.body._id);
  expect(foundClub).toBeDefined();
});
```

---

## Helper Utilities

### 1. S3 Mocking (`helpers/mockS3.js`)

**Purpose:** Mock AWS S3 upload/delete operations without requiring actual S3 connection

**Functions:**
- `enableS3Mock()` - Replace uploadToS3 with mock implementation
- `disableS3Mock()` - Restore original functions
- `getMockUploadCalls()` - Get mock upload history
- `clearMockUploadHistory()` - Clear mock history

**Usage:**
```javascript
const { enableS3Mock, disableS3Mock } = require('../helpers/mockS3');

beforeAll(() => {
  s3Mock = enableS3Mock();
});

afterAll(() => {
  disableS3Mock();
});

test('should upload file', async () => {
  // ... make request with file upload ...
  
  // Verify S3 mock was called
  expect(s3Mock.uploadToS3).toHaveBeenCalledTimes(1);
  const s3Call = s3Mock.uploadToS3.mock.calls[0][0];
  expect(s3Call.originalname).toBe('test-file.jpg');
});
```

**Mock Behavior:**
- Returns fake S3 URLs: `https://mock-s3-bucket.s3.amazonaws.com/uploads/{timestamp}-{filename}`
- Simulates successful upload without actual S3 connection
- Tracks all calls for verification

---

### 2. Performance Validation (`helpers/performance.js`)

**Purpose:** Validate API response times meet performance requirements (< 500ms)

**Functions:**

**`measureTime(fn)`**
```javascript
const { result, duration } = await measureTime(async () => {
  return await someAsyncOperation();
});
console.log(`Operation took ${duration}ms`);
```

**`assertPerformance(duration, limit, operationName)`**
```javascript
assertPerformance(duration, 500, 'POST /api/posts');
// Throws error if duration > 500ms
```

**`validateResponseTime(requestFn, limit, operationName)`**
```javascript
const { response, duration } = await validateResponseTime(
  () => request(app).get('/api/posts'),
  500,
  'GET /api/posts'
);
```

**`PerformanceTracker` class**
```javascript
const tracker = new PerformanceTracker();

// Add measurements
tracker.add('POST /api/posts', 234);
tracker.add('GET /api/clubs', 156);

// Get statistics
const stats = tracker.getStats();
// { count: 2, avg: 195, min: 156, max: 234, total: 390 }

// Print summary
tracker.printSummary();
// 📊 Performance Summary:
//    Total requests: 2
//    Average time: 195ms
//    Fastest: 156ms
//    Slowest: 234ms
```

**Usage in Tests:**
```javascript
const performanceTracker = new PerformanceTracker();

afterAll(() => {
  performanceTracker.printSummary();
});

test('should create post within 500ms', async () => {
  const startTime = Date.now();
  
  const response = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ contentText: 'Test' });
  
  const duration = Date.now() - startTime;
  performanceTracker.add('POST /api/posts', duration);
  
  expect(duration).toBeLessThan(500);
  console.log(`⚡ Post creation: ${duration}ms`);
});
```

---

## Test Database Setup

**File:** `testDbSetup.js`

**Uses:** `mongodb-memory-server` for isolated in-memory MongoDB instance

**Functions:**
- `setupTestDB()` - Create and connect to memory database
- `teardownTestDB()` - Disconnect and stop memory database
- `clearTestDB()` - Clear all collections between tests

**Usage:**
```javascript
describe('My Test Suite', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB(); // Clean slate for each test
  });

  test('...', async () => {
    // Test with isolated database
  });
});
```

---

## Running the Tests

### Run All Tests
```bash
npm test
```

### Run Specific Test File
```bash
npm test -- tests/integration/postUpload.test.js
npm test -- tests/integration/profileEdit.test.js
npm test -- tests/integration/clubCreation.test.js
```

### Run Tests in Watch Mode
```bash
npm test -- --watch
```

### Run Tests with Coverage
```bash
npm test -- --coverage
```

### Run Tests Sequentially (Recommended)
```bash
npm test -- --runInBand
```

---

## Performance Requirements

All integration tests validate the following performance requirements:

| Operation | Endpoint | Max Response Time |
|-----------|----------|-------------------|
| Create post with image | `POST /api/posts` | 500ms |
| Create text-only post | `POST /api/posts` | 500ms |
| Update profile | `PUT /api/users/profile` | 500ms |
| Upload avatar | `PUT /api/users/avatar` | 500ms |
| Create club | `POST /api/clubs` | 500ms |
| List clubs | `GET /api/clubs` | 500ms |
| Get specific club | `GET /api/clubs/:id` | 500ms |
| Get posts feed | `GET /api/posts` | 500ms |

**Validation Method:**
```javascript
const startTime = Date.now();
const response = await request(app).get('/api/endpoint');
const duration = Date.now() - startTime;

expect(duration).toBeLessThan(500);
console.log(`⚡ Operation: ${duration}ms`);
```

---

## Test Output Examples

### Successful Test Run
```
Integration: Post Upload with Image
  POST /api/posts - Upload with Image
    ⚡ Post creation with image: 234ms
    ✅ Post created with image:
       Post ID: 507f1f77bcf86cd799439011
       Image URL: https://mock-s3-bucket.s3.amazonaws.com/uploads/1234567890-test-photo.jpg
       S3 Upload called: 1 time(s)
    ✓ should create post with image upload and return 201 with imageUrl (245ms)
    
  POST /api/posts - Performance Benchmarks
    📊 Performance Benchmark (10 posts):
       Average: 187ms
       Min: 156ms
       Max: 234ms
       All under 500ms: YES ✅
    ✓ should create 10 posts and average < 500ms (1892ms)

📊 Performance Summary:
   Total requests: 15
   Average time: 192ms
   Fastest: 145ms
   Slowest: 278ms
   
   By Operation:
   - POST /api/posts (with image): 234ms (1 calls)
   - POST /api/posts (text-only): 178ms (3 calls)
   - Sequential post #1: 167ms (1 calls)
   - Sequential post #2: 145ms (1 calls)
   - Sequential post #3: 156ms (1 calls)
```

### Failed Performance Test
```
✗ should create post within 500ms (567ms)

  Operation took 567ms, exceeding limit of 500ms

  Expected: < 500
  Received: 567
```

---

## Best Practices

### 1. Test Isolation
- Each test should be independent
- Use `beforeEach` to reset database state
- Don't rely on test execution order

### 2. Performance Tracking
- Always track critical operation response times
- Use `PerformanceTracker` for comprehensive metrics
- Print summaries at the end of test suites

### 3. Database Verification
- Always verify changes are persisted in database
- Don't just check API responses
- Use DAL functions to query database directly

### 4. Error Validation
- Test both success and error cases
- Verify error status codes and messages
- Ensure validation errors are properly caught

### 5. Authentication
- Always test authenticated and unauthenticated scenarios
- Verify 403 responses for missing auth
- Test authorization (user can only edit their own content)

---

## Troubleshooting

### Tests Timing Out
- Increase Jest timeout: `jest.setTimeout(30000)`
- Check database connection
- Ensure MongoDB memory server is running

### S3 Mock Not Working
- Verify `enableS3Mock()` is called in `beforeAll`
- Check that S3 module is being imported correctly
- Clear mock history between tests if needed

### Database Not Clearing
- Ensure `clearTestDB()` is called in `beforeEach`
- Check MongoDB connection state
- Verify collections are being accessed correctly

### Performance Tests Failing
- Check if operations are actually slow
- Verify no external API calls are being made (should be mocked)
- Run tests sequentially with `--runInBand`
- Ensure database indexes are created

---

## Continuous Integration

### GitHub Actions Example
```yaml
name: Integration Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm install
      
      - name: Run integration tests
        run: npm test -- --runInBand --coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v2
```

---

## Future Enhancements

### Planned Test Coverage
- [ ] Event creation and RSVP workflow
- [ ] Comment on posts with mentions
- [ ] Like/unlike toggle functionality
- [ ] Admin dashboard operations
- [ ] Real-time notifications (Socket.io)
- [ ] Batch operations performance
- [ ] Concurrent user scenarios
- [ ] File upload size limits
- [ ] Image format validation
- [ ] Database transaction rollbacks

### Performance Improvements
- [ ] Add response time percentiles (p50, p95, p99)
- [ ] Track memory usage during tests
- [ ] Add load testing scenarios
- [ ] Measure database query performance
- [ ] Profile slow operations

---

## Summary

The integration test suite provides comprehensive coverage of critical user workflows:

✅ **Post Upload with Image** - 14 test cases, 100% passing
✅ **Profile Edit with Avatar** - 15 test cases, 100% passing
✅ **Club Creation** - 20 test cases, 100% passing

**Total:** 49 integration test cases

**Performance:** All operations < 500ms validated

**Mocking:** S3 uploads fully mocked, no external dependencies

**Isolation:** MongoDB memory server ensures test independence

**Documentation:** Comprehensive test documentation and examples

---

## Contact & Support

For questions or issues with the test suite:
- Check test output logs for detailed error messages
- Review this documentation for common issues
- Verify all dependencies are installed: `npm install`
- Ensure Node.js version >= 18

Happy Testing! 🧪✨
