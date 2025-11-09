/**
 * Integration Test: Profile Edit with Avatar Upload
 * Tests: PUT /api/users/profile and PUT /api/users/avatar with file upload
 * Validates: Updated bio/avatar in DB, 200 status, response time < 500ms
 */

const request = require('supertest');
const path = require('path');
const fs = require('fs');
const app = require('../../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('../testDbSetup');
const { enableS3Mock, disableS3Mock } = require('../helpers/mockS3');
const { PerformanceTracker } = require('../helpers/performance');
const userDAL = require('../../src/dal/userDAL');
const bcrypt = require('bcryptjs');

describe('Integration: Profile Edit with Avatar Upload', () => {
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

    // Create test user
    const hashedPassword = await bcrypt.hash('password123', 10);
    testUser = await userDAL.createUser({
      username: 'profileuser',
      email: 'profile@cubuzz.edu',
      passwordHash: hashedPassword,
      name: 'Profile User',
      department: 'Engineering',
      interests: ['Coding', 'Gaming'],
      bio: 'Original bio'
    });

    // Login to get token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'profile@cubuzz.edu',
        password: 'password123'
      });

    authToken = loginResponse.body.token;
  });

  describe('PUT /api/users/profile - Update Profile Info', () => {
    test('should update user bio and return 200', async () => {
      const newBio = 'This is my updated bio! 🎉 I love coding and building cool stuff.';

      const startTime = Date.now();
      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          bio: newBio,
          name: 'Updated Name'
        });
      const duration = Date.now() - startTime;
      performanceTracker.add('PUT /api/users/profile', duration);

      // Assert response
      expect(response.status).toBe(200);
      expect(response.body).toBeDefined();
      expect(response.body.bio).toBe(newBio);
      expect(response.body.name).toBe('Updated Name');
      expect(response.body.username).toBe('profileuser');

      // Assert performance (< 500ms)
      expect(duration).toBeLessThan(500);
      console.log(`⚡ Profile update: ${duration}ms`);

      // Verify changes are saved in database
      const updatedUser = await userDAL.getUserById(testUser._id);
      expect(updatedUser.bio).toBe(newBio);
      expect(updatedUser.name).toBe('Updated Name');

      console.log('✅ Profile bio updated successfully');
      console.log('   New bio:', newBio);
      console.log('   New name:', 'Updated Name');
    });

    test('should update department', async () => {
      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          department: 'Computer Science'
        });

      expect(response.status).toBe(200);
      expect(response.body.department).toBe('Computer Science');

      // Verify in DB
      const updatedUser = await userDAL.getUserById(testUser._id);
      expect(updatedUser.department).toBe('Computer Science');

      console.log('✅ Department updated to Computer Science');
    });

    test('should update interests array', async () => {
      const newInterests = ['AI', 'Machine Learning', 'Web Development'];

      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          interests: newInterests
        });

      expect(response.status).toBe(200);
      expect(response.body.interests).toEqual(newInterests);

      // Verify in DB
      const updatedUser = await userDAL.getUserById(testUser._id);
      expect(updatedUser.interests).toEqual(newInterests);

      console.log('✅ Interests updated:', newInterests);
    });

    test('should update multiple fields at once', async () => {
      const updates = {
        name: 'John Doe',
        bio: 'Software Engineer | Tech Enthusiast',
        department: 'Software Engineering',
        interests: ['JavaScript', 'React', 'Node.js']
      };

      const startTime = Date.now();
      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updates);
      const duration = Date.now() - startTime;

      expect(response.status).toBe(200);
      expect(response.body.name).toBe(updates.name);
      expect(response.body.bio).toBe(updates.bio);
      expect(response.body.department).toBe(updates.department);
      expect(response.body.interests).toEqual(updates.interests);

      // Verify all fields in DB
      const updatedUser = await userDAL.getUserById(testUser._id);
      expect(updatedUser.name).toBe(updates.name);
      expect(updatedUser.bio).toBe(updates.bio);
      expect(updatedUser.department).toBe(updates.department);
      expect(updatedUser.interests).toEqual(updates.interests);

      // Performance check
      expect(duration).toBeLessThan(500);
      console.log(`⚡ Multiple fields update: ${duration}ms`);
      console.log('✅ All profile fields updated successfully');
    });

    test('should reject bio longer than 500 characters', async () => {
      const longBio = 'a'.repeat(501);

      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          bio: longBio
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for bio too long');
    });

    test('should reject name shorter than 2 characters', async () => {
      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'A'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for name too short');
    });

    test('should reject interests with more than 20 items', async () => {
      const tooManyInterests = Array.from({ length: 21 }, (_, i) => `Interest ${i + 1}`);

      const response = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          interests: tooManyInterests
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for too many interests');
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .put('/api/users/profile')
        .send({
          bio: 'Trying without auth'
        });

      expect(response.status).toBe(403);

      console.log('✅ Authentication required for profile update');
    });
  });

  describe('PUT /api/users/avatar - Upload Avatar Image', () => {
    test('should upload avatar and return 200 with avatarUrl', async () => {
      // Create test avatar image
      const testAvatarPath = path.join(__dirname, '../fixtures/test-avatar.jpg');
      let testAvatar;

      if (!fs.existsSync(testAvatarPath)) {
        const fixturesDir = path.join(__dirname, '../fixtures');
        if (!fs.existsSync(fixturesDir)) {
          fs.mkdirSync(fixturesDir, { recursive: true });
        }
        // Create minimal JPEG
        testAvatar = Buffer.from([
          0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
          0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43
        ]);
        fs.writeFileSync(testAvatarPath, testAvatar);
      } else {
        testAvatar = fs.readFileSync(testAvatarPath);
      }

      const startTime = Date.now();
      const response = await request(app)
        .put('/api/users/avatar')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('avatar', testAvatar, 'my-avatar.jpg');
      const duration = Date.now() - startTime;
      performanceTracker.add('PUT /api/users/avatar', duration);

      // Assert response
      expect(response.status).toBe(200);
      expect(response.body).toBeDefined();
      expect(response.body.avatarUrl).toBeDefined();
      expect(response.body.avatarUrl).toContain('https://');
      expect(response.body.avatarUrl).toContain('.jpg');

      // Assert performance (< 500ms)
      expect(duration).toBeLessThan(500);
      console.log(`⚡ Avatar upload: ${duration}ms`);

      // Verify avatar is saved in database
      const updatedUser = await userDAL.getUserById(testUser._id);
      expect(updatedUser.avatarUrl).toBe(response.body.avatarUrl);

      // Verify S3 mock was called
      expect(s3Mock.uploadToS3).toHaveBeenCalled();

      console.log('✅ Avatar uploaded successfully');
      console.log('   Avatar URL:', response.body.avatarUrl);
      console.log('   S3 Upload called:', s3Mock.uploadToS3.mock.calls.length, 'time(s)');
    });

    test('should replace existing avatar', async () => {
      // Set initial avatar
      const initialAvatarUrl = 'https://old-avatar.com/image.jpg';
      await userDAL.updateUser(testUser._id, { avatarUrl: initialAvatarUrl });

      // Upload new avatar
      const testAvatar = Buffer.from([
        0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46
      ]);

      const response = await request(app)
        .put('/api/users/avatar')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('avatar', testAvatar, 'new-avatar.jpg');

      expect(response.status).toBe(200);
      expect(response.body.avatarUrl).not.toBe(initialAvatarUrl);
      expect(response.body.avatarUrl).toContain('new-avatar.jpg');

      // Verify in DB
      const updatedUser = await userDAL.getUserById(testUser._id);
      expect(updatedUser.avatarUrl).toBe(response.body.avatarUrl);

      console.log('✅ Avatar replaced successfully');
      console.log('   Old:', initialAvatarUrl);
      console.log('   New:', response.body.avatarUrl);
    });

    test('should reject non-image files', async () => {
      const textFile = Buffer.from('This is a text file, not an image');

      const response = await request(app)
        .put('/api/users/avatar')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('avatar', textFile, 'document.txt');

      // Multer should reject
      expect([400, 415]).toContain(response.status);

      console.log('✅ Non-image file rejected');
    });

    test('should require authentication', async () => {
      const testAvatar = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]);

      const response = await request(app)
        .put('/api/users/avatar')
        .attach('avatar', testAvatar, 'avatar.jpg');

      expect(response.status).toBe(403);

      console.log('✅ Authentication required for avatar upload');
    });
  });

  describe('Combined Profile + Avatar Update Flow', () => {
    test('should update profile info and avatar in sequence', async () => {
      const durations = [];

      // Step 1: Update profile info
      const startProfile = Date.now();
      const profileResponse = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Complete Profile',
          bio: 'Full-stack developer | Tech enthusiast | Coffee lover ☕',
          department: 'Computer Science',
          interests: ['JavaScript', 'Python', 'React', 'Node.js']
        });
      const profileDuration = Date.now() - startProfile;
      durations.push(profileDuration);

      expect(profileResponse.status).toBe(200);
      expect(profileResponse.body.name).toBe('Complete Profile');

      // Step 2: Upload avatar
      const testAvatar = Buffer.from([
        0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46
      ]);

      const startAvatar = Date.now();
      const avatarResponse = await request(app)
        .put('/api/users/avatar')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('avatar', testAvatar, 'profile-pic.jpg');
      const avatarDuration = Date.now() - startAvatar;
      durations.push(avatarDuration);

      expect(avatarResponse.status).toBe(200);
      expect(avatarResponse.body.avatarUrl).toBeDefined();

      // Verify complete profile in DB
      const finalUser = await userDAL.getUserById(testUser._id);
      expect(finalUser.name).toBe('Complete Profile');
      expect(finalUser.bio).toContain('Full-stack developer');
      expect(finalUser.avatarUrl).toBe(avatarResponse.body.avatarUrl);
      expect(finalUser.interests).toEqual(['JavaScript', 'Python', 'React', 'Node.js']);

      // Performance check - both operations under 500ms
      expect(profileDuration).toBeLessThan(500);
      expect(avatarDuration).toBeLessThan(500);

      const totalDuration = durations.reduce((sum, d) => sum + d, 0);
      console.log('✅ Complete profile update flow:');
      console.log(`   Profile update: ${profileDuration}ms`);
      console.log(`   Avatar upload: ${avatarDuration}ms`);
      console.log(`   Total time: ${totalDuration}ms`);
    });

    test('should fetch complete profile after updates', async () => {
      // Update profile
      await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Fetch Test User',
          bio: 'Testing profile fetch'
        });

      // Upload avatar
      const testAvatar = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]);
      await request(app)
        .put('/api/users/avatar')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('avatar', testAvatar, 'avatar.jpg');

      // Fetch profile
      const startTime = Date.now();
      const getResponse = await request(app)
        .get('/api/users/me')
        .set('Authorization', `Bearer ${authToken}`);
      const duration = Date.now() - startTime;

      expect(getResponse.status).toBe(200);
      expect(getResponse.body.name).toBe('Fetch Test User');
      expect(getResponse.body.bio).toBe('Testing profile fetch');
      expect(getResponse.body.avatarUrl).toBeDefined();

      // Performance check
      expect(duration).toBeLessThan(500);
      console.log(`⚡ Profile fetch: ${duration}ms`);
      console.log('✅ Complete profile fetched with all updates');
    });
  });

  describe('Performance Benchmarks - Profile Updates', () => {
    test('should handle 10 consecutive profile updates efficiently', async () => {
      const durations = [];

      for (let i = 1; i <= 10; i++) {
        const startTime = Date.now();

        const response = await request(app)
          .put('/api/users/profile')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            bio: `Updated bio version ${i}`
          });

        const duration = Date.now() - startTime;
        durations.push(duration);

        expect(response.status).toBe(200);
        expect(response.body.bio).toBe(`Updated bio version ${i}`);
      }

      const avgDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
      const maxDuration = Math.max(...durations);
      const minDuration = Math.min(...durations);

      expect(avgDuration).toBeLessThan(500);

      console.log('📊 Profile Update Benchmark (10 updates):');
      console.log(`   Average: ${Math.round(avgDuration)}ms`);
      console.log(`   Min: ${minDuration}ms`);
      console.log(`   Max: ${maxDuration}ms`);
      console.log(`   All under 500ms: ${durations.every(d => d < 500) ? 'YES ✅' : 'NO ❌'}`);
    });
  });
});
