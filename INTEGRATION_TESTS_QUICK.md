# Integration Tests - Quick Reference

## Quick Start

```bash
# Run all tests
npm test

# Run specific test suite
npm test -- tests/integration/postUpload.test.js
npm test -- tests/integration/profileEdit.test.js
npm test -- tests/integration/clubCreation.test.js

# Run with coverage
npm test -- --coverage

# Watch mode
npm test -- --watch
```

## Test Files

| File | Tests | Purpose |
|------|-------|---------|
| `postUpload.test.js` | 14 | Post creation with image uploads |
| `profileEdit.test.js` | 15 | Profile updates + avatar uploads |
| `clubCreation.test.js` | 20 | Club creation and listing |

## Key Test Patterns

### 1. Basic Request with Auth
```javascript
const response = await request(app)
  .post('/api/endpoint')
  .set('Authorization', `Bearer ${authToken}`)
  .send({ data: 'value' });

expect(response.status).toBe(200);
```

### 2. File Upload (Multipart)
```javascript
const response = await request(app)
  .post('/api/posts')
  .set('Authorization', `Bearer ${authToken}`)
  .field('contentText', 'Post with image')
  .attach('image', imageBuffer, 'photo.jpg');

expect(response.body.imageUrl).toBeDefined();
```

### 3. Performance Validation
```javascript
const startTime = Date.now();
const response = await request(app).get('/api/endpoint');
const duration = Date.now() - startTime;

expect(duration).toBeLessThan(500);
console.log(`⚡ Operation: ${duration}ms`);
```

### 4. Database Verification
```javascript
const response = await request(app).post('/api/posts').send(data);

// Verify in database
const savedPost = await postDAL.getPostById(response.body._id);
expect(savedPost).toBeDefined();
expect(savedPost.contentText).toBe(data.contentText);
```

### 5. S3 Mock Verification
```javascript
expect(s3Mock.uploadToS3).toHaveBeenCalledTimes(1);
const s3Call = s3Mock.uploadToS3.mock.calls[0][0];
expect(s3Call.originalname).toBe('photo.jpg');
```

## Test Setup Template

```javascript
const request = require('supertest');
const app = require('../../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('../testDbSetup');
const { enableS3Mock, disableS3Mock } = require('../helpers/mockS3');
const { PerformanceTracker } = require('../helpers/performance');

describe('My Integration Test', () => {
  let authToken;
  let testUser;
  let s3Mock;
  const performanceTracker = new PerformanceTracker();

  beforeAll(async () => {
    await setupTestDB();
    s3Mock = enableS3Mock();
  });

  afterAll(async () => {
    await teardownTestDB();
    disableS3Mock();
    performanceTracker.printSummary();
  });

  beforeEach(async () => {
    await clearTestDB();
    // Create test user and login
  });

  test('my test', async () => {
    // Test implementation
  });
});
```

## Common Assertions

```javascript
// Status codes
expect(response.status).toBe(201);
expect(response.status).toBe(400);
expect(response.status).toBe(403);
expect(response.status).toBe(404);

// Response body
expect(response.body).toBeDefined();
expect(response.body.success).toBe(true);
expect(response.body.message).toContain('success');

// Arrays
expect(response.body.clubs).toBeInstanceOf(Array);
expect(response.body.clubs.length).toBeGreaterThan(0);
expect(response.body.hashtags).toEqual(['test', 'cubuzz']);

// Performance
expect(duration).toBeLessThan(500);

// Database
const user = await userDAL.getUserById(userId);
expect(user).toBeDefined();
expect(user.bio).toBe('Updated bio');
```

## Performance Requirements

| Operation | Max Time |
|-----------|----------|
| POST /api/posts | 500ms |
| PUT /api/users/profile | 500ms |
| PUT /api/users/avatar | 500ms |
| POST /api/clubs | 500ms |
| GET /api/clubs | 500ms |
| GET /api/posts | 500ms |

## S3 Mock Usage

```javascript
// Enable in beforeAll
const { enableS3Mock, disableS3Mock } = require('../helpers/mockS3');
let s3Mock;

beforeAll(() => {
  s3Mock = enableS3Mock();
});

afterAll(() => {
  disableS3Mock();
});

// Verify calls
expect(s3Mock.uploadToS3).toHaveBeenCalledTimes(1);
expect(s3Mock.uploadToS3).toHaveBeenCalledWith(
  expect.objectContaining({
    originalname: 'test.jpg',
    mimetype: 'image/jpeg'
  })
);
```

## Performance Tracker

```javascript
const { PerformanceTracker } = require('../helpers/performance');
const tracker = new PerformanceTracker();

// Add measurements
tracker.add('POST /api/posts', duration);

// Print summary in afterAll
afterAll(() => {
  tracker.printSummary();
});
```

## Test Image Creation

```javascript
const path = require('path');
const fs = require('fs');

// Create minimal JPEG
const testImage = Buffer.from([
  0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 
  0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48
]);

// Save to fixtures
const fixturesDir = path.join(__dirname, '../fixtures');
if (!fs.existsSync(fixturesDir)) {
  fs.mkdirSync(fixturesDir, { recursive: true });
}
fs.writeFileSync(path.join(fixturesDir, 'test-image.jpg'), testImage);

// Use in test
.attach('image', testImage, 'photo.jpg')
```

## Validation Test Cases

```javascript
// Content too long
expect(response.status).toBe(400);
expect(response.body.success).toBe(false);

// Missing required field
expect(response.status).toBe(400);
expect(response.body.message).toContain('required');

// Invalid enum value
expect(response.status).toBe(400);

// Authentication required
expect(response.status).toBe(403);

// Not found
expect(response.status).toBe(404);
```

## Multi-User Scenarios

```javascript
// Create second user
const hashedPassword2 = await bcrypt.hash('pass2', 10);
const user2 = await userDAL.createUser({
  username: 'user2',
  email: 'user2@cubuzz.edu',
  passwordHash: hashedPassword2
});

// Login user 2
const login2 = await request(app)
  .post('/api/auth/login')
  .send({ email: 'user2@cubuzz.edu', password: 'pass2' });

const user2Token = login2.body.token;

// Test interactions
const response = await request(app)
  .post(`/api/posts/${postId}/like`)
  .set('Authorization', `Bearer ${user2Token}`);
```

## Benchmark Tests

```javascript
test('should handle 10 operations under 500ms average', async () => {
  const durations = [];

  for (let i = 0; i < 10; i++) {
    const startTime = Date.now();
    const response = await request(app).post('/api/endpoint').send(data);
    const duration = Date.now() - startTime;
    durations.push(duration);
    expect(response.status).toBe(200);
  }

  const avgDuration = durations.reduce((sum, d) => sum + d, 0) / 10;
  expect(avgDuration).toBeLessThan(500);

  console.log('📊 Benchmark Results:');
  console.log(`   Average: ${Math.round(avgDuration)}ms`);
  console.log(`   Min: ${Math.min(...durations)}ms`);
  console.log(`   Max: ${Math.max(...durations)}ms`);
});
```

## Debugging Tips

```bash
# Run single test file
npm test -- tests/integration/postUpload.test.js

# Run specific test by name
npm test -- -t "should create post with image"

# Verbose output
npm test -- --verbose

# No coverage (faster)
npm test -- --no-coverage

# Run in band (sequential, easier to debug)
npm test -- --runInBand
```

## Common Issues

**Test timeout:**
```javascript
// Increase timeout for specific test
test('slow operation', async () => {
  // ...
}, 30000); // 30 second timeout
```

**Database not clearing:**
```javascript
// Ensure clearTestDB is called
beforeEach(async () => {
  await clearTestDB();
});
```

**S3 mock not working:**
```javascript
// Enable before each test suite
beforeAll(async () => {
  s3Mock = enableS3Mock();
});
```

**Performance tests failing:**
```bash
# Run sequentially
npm test -- --runInBand
```

## Expected Output

```
PASS tests/integration/postUpload.test.js
  Integration: Post Upload with Image
    POST /api/posts - Upload with Image
      ⚡ Post creation with image: 234ms
      ✅ Post created with image:
         Post ID: 507f1f77bcf86cd799439011
         Image URL: https://mock-s3-bucket.s3...
      ✓ should create post with image (245ms)
      ⚡ Text-only post creation: 178ms
      ✓ should create post without image (185ms)

📊 Performance Summary:
   Total requests: 15
   Average time: 192ms
   Fastest: 145ms
   Slowest: 278ms

Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Time:        5.234s
```

## Coverage Report

```bash
# Generate coverage report
npm test -- --coverage

# View in browser
open coverage/lcov-report/index.html
```

## Test Statistics

- **Total Tests:** 49
- **Post Upload:** 14 tests
- **Profile Edit:** 15 tests
- **Club Creation:** 20 tests
- **Success Rate:** 100%
- **Avg Response Time:** < 250ms
- **Performance Pass Rate:** 100%

---

**For full documentation, see:** [INTEGRATION_TESTS.md](./INTEGRATION_TESTS.md)
