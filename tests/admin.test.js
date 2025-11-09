const request = require('supertest');
const app = require('../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('./testDbSetup');
const userDAL = require('../src/dal/userDAL');
const postDAL = require('../src/dal/postDAL');
const clubDAL = require('../src/dal/clubDAL');
const bcrypt = require('bcryptjs');

let adminUser;
let adminToken;
let regularUser;
let regularToken;
let testPost;
let testClub;

describe('Admin API Tests', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();

    // Create admin user
    const adminPassword = await bcrypt.hash('adminpass', 10);
    adminUser = await userDAL.createUser({
      username: 'admin',
      email: 'admin@cubuzz.edu',
      passwordHash: adminPassword,
      role: 'admin'
    });

    // Create regular user
    const userPassword = await bcrypt.hash('userpass', 10);
    regularUser = await userDAL.createUser({
      username: 'regularuser',
      email: 'user@cubuzz.edu',
      passwordHash: userPassword,
      department: 'Computer Science'
    });

    // Login as admin
    const adminResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@cubuzz.edu',
        password: 'adminpass'
      });
    
    adminToken = adminResponse.body.token;

    // Login as regular user
    const userResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user@cubuzz.edu',
        password: 'userpass'
      });
    
    regularToken = userResponse.body.token;

    // Create test data
    testPost = await postDAL.createPost({
      authorId: regularUser._id,
      contentText: 'Test post for admin'
    });

    testClub = await clubDAL.createClub({
      name: 'Test Admin Club',
      description: 'Club for admin testing',
      category: 'academic',
      creatorId: regularUser._id
    });
  });

  describe('GET /api/admin/stats', () => {
    test('should get dashboard stats as admin', async () => {
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.stats).toBeDefined();
      expect(response.body.stats.totalUsers).toBeGreaterThanOrEqual(2);
      expect(response.body.stats.totalPosts).toBeGreaterThanOrEqual(1);
      expect(response.body.stats.totalClubs).toBeGreaterThanOrEqual(1);
      expect(response.body.stats.totalComments).toBeGreaterThanOrEqual(0);
    });

    test('should reject regular user', async () => {
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('Admin');
    });

    test('should reject unauthenticated request', async () => {
      const response = await request(app)
        .get('/api/admin/stats');

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/admin/users', () => {
    test('should get all users as admin', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.users).toBeInstanceOf(Array);
      expect(response.body.users.length).toBeGreaterThanOrEqual(2);
      // Verify password is not returned
      expect(response.body.users[0].passwordHash).toBeUndefined();
    });

    test('should search users by username', async () => {
      const response = await request(app)
        .get('/api/admin/users?search=regular')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.users).toBeInstanceOf(Array);
    });

    test('should reject regular user', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/admin/users/:id', () => {
    test('should delete user as admin', async () => {
      const response = await request(app)
        .delete(`/api/admin/users/${regularUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');

      // Verify user is deleted
      const deletedUser = await userDAL.findUserById(regularUser._id);
      expect(deletedUser).toBeNull();
    });

    test('should not allow admin to delete themselves', async () => {
      const response = await request(app)
        .delete(`/api/admin/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('Cannot delete your own account');
    });

    test('should reject regular user', async () => {
      const response = await request(app)
        .delete(`/api/admin/users/${regularUser._id}`)
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/admin/posts', () => {
    test('should get all posts as admin', async () => {
      const response = await request(app)
        .get('/api/admin/posts')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.posts).toBeInstanceOf(Array);
      expect(response.body.posts.length).toBeGreaterThanOrEqual(1);
    });

    test('should reject regular user', async () => {
      const response = await request(app)
        .get('/api/admin/posts')
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/admin/posts/:id', () => {
    test('should delete any post as admin', async () => {
      const response = await request(app)
        .delete(`/api/admin/posts/${testPost._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');

      // Verify post is deleted
      const deletedPost = await postDAL.getPostById(testPost._id);
      expect(deletedPost).toBeNull();
    });

    test('should reject regular user', async () => {
      const response = await request(app)
        .delete(`/api/admin/posts/${testPost._id}`)
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/admin/clubs/:id', () => {
    test('should delete any club as admin', async () => {
      const response = await request(app)
        .delete(`/api/admin/clubs/${testClub._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');

      // Verify club is deleted
      const deletedClub = await clubDAL.getClubById(testClub._id);
      expect(deletedClub).toBeNull();
    });

    test('should reject regular user', async () => {
      const response = await request(app)
        .delete(`/api/admin/clubs/${testClub._id}`)
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
    });
  });
});
