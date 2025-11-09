const request = require('supertest');
const app = require('../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('./testDbSetup');
const userDAL = require('../src/dal/userDAL');
const postDAL = require('../src/dal/postDAL');
const bcrypt = require('bcryptjs');

let testUser;
let authToken;
let testPost;

describe('Post API Tests', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();

    // Create test user
    const hashedPassword = await bcrypt.hash('password123', 10);
    testUser = await userDAL.createUser({
      username: 'testuser',
      email: 'test@cubuzz.edu',
      passwordHash: hashedPassword,
      department: 'Computer Science',
      interests: ['Programming', 'AI']
    });

    // Login to get token
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@cubuzz.edu',
        password: 'password123'
      });
    
    authToken = response.body.token;

    // Create a test post
    testPost = await postDAL.createPost({
      authorId: testUser._id,
      contentText: 'Test post content',
      hashtags: ['test', 'cubuzz']
    });
  });

  describe('GET /api/posts', () => {
    test('should get recent posts feed', async () => {
      const response = await request(app)
        .get('/api/posts')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.posts).toBeInstanceOf(Array);
      expect(response.body.posts.length).toBeGreaterThan(0);
      expect(response.body.filter).toBe('recent');
    });

    test('should filter posts by department', async () => {
      const response = await request(app)
        .get('/api/posts?filter=department')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.filter).toBe('department');
    });

    test('should filter posts by interests', async () => {
      const response = await request(app)
        .get('/api/posts?filter=interests')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.filter).toBe('interests');
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .get('/api/posts');

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/posts', () => {
    test('should create a new post', async () => {
      const response = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contentText: 'New test post',
          hashtags: ['new', 'post']
        });

      expect(response.status).toBe(201);
      expect(response.body.contentText).toBe('New test post');
      expect(response.body.hashtags).toEqual(['new', 'post']);
      expect(response.body.author).toBeDefined();
      expect(response.body.author._id).toBe(testUser._id.toString());
    });

    test('should reject post without content', async () => {
      const response = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          hashtags: ['test']
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('required');
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .post('/api/posts')
        .send({
          contentText: 'Test post'
        });

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/posts/:id', () => {
    test('should get a specific post', async () => {
      const response = await request(app)
        .get(`/api/posts/${testPost._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body._id).toBe(testPost._id.toString());
      expect(response.body.contentText).toBe('Test post content');
    });

    test('should return 404 for non-existent post', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/posts/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/posts/:id', () => {
    test('should update own post', async () => {
      const response = await request(app)
        .put(`/api/posts/${testPost._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contentText: 'Updated content',
          hashtags: ['updated']
        });

      expect(response.status).toBe(200);
      expect(response.body.contentText).toBe('Updated content');
      expect(response.body.hashtags).toEqual(['updated']);
    });

    test('should not allow updating other user\'s post', async () => {
      // Create another user
      const hashedPassword = await bcrypt.hash('password456', 10);
      const otherUser = await userDAL.createUser({
        username: 'otheruser',
        email: 'other@cubuzz.edu',
        passwordHash: hashedPassword
      });

      // Login as other user
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'other@cubuzz.edu',
          password: 'password456'
        });

      const otherToken = loginResponse.body.token;

      const response = await request(app)
        .put(`/api/posts/${testPost._id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          contentText: 'Trying to update'
        });

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('author');
    });
  });

  describe('DELETE /api/posts/:id', () => {
    test('should delete own post', async () => {
      const response = await request(app)
        .delete(`/api/posts/${testPost._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');

      // Verify post is deleted
      const deletedPost = await postDAL.getPostById(testPost._id);
      expect(deletedPost).toBeNull();
    });

    test('should allow admin to delete any post', async () => {
      // Create admin user
      const hashedPassword = await bcrypt.hash('adminpass', 10);
      const adminUser = await userDAL.createUser({
        username: 'admin',
        email: 'admin@cubuzz.edu',
        passwordHash: hashedPassword,
        role: 'admin'
      });

      // Login as admin
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@cubuzz.edu',
          password: 'adminpass'
        });

      const adminToken = loginResponse.body.token;

      const response = await request(app)
        .delete(`/api/posts/${testPost._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/posts/:id/comments', () => {
    test('should add comment to post', async () => {
      const response = await request(app)
        .post(`/api/posts/${testPost._id}/comments`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contentText: 'Test comment'
        });

      expect(response.status).toBe(201);
      expect(response.body.contentText).toBe('Test comment');
      expect(response.body.post).toBe(testPost._id.toString());

      // Verify comment count increased
      const updatedPost = await postDAL.getPostById(testPost._id);
      expect(updatedPost.commentsCount).toBe(1);
    });

    test('should reject empty comment', async () => {
      const response = await request(app)
        .post(`/api/posts/${testPost._id}/comments`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contentText: ''
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/posts/:id/comments', () => {
    test('should get comments for post', async () => {
      // Add a comment first
      await request(app)
        .post(`/api/posts/${testPost._id}/comments`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contentText: 'Test comment'
        });

      const response = await request(app)
        .get(`/api/posts/${testPost._id}/comments`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.comments).toBeInstanceOf(Array);
      expect(response.body.comments.length).toBe(1);
      expect(response.body.comments[0].contentText).toBe('Test comment');
    });
  });

  describe('POST /api/posts/:id/like', () => {
    test('should like a post', async () => {
      const response = await request(app)
        .post(`/api/posts/${testPost._id}/like`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.liked).toBe(true);
      expect(response.body.likesCount).toBe(1);
    });

    test('should unlike a post when liked again', async () => {
      // Like first
      await request(app)
        .post(`/api/posts/${testPost._id}/like`)
        .set('Authorization', `Bearer ${authToken}`);

      // Unlike
      const response = await request(app)
        .post(`/api/posts/${testPost._id}/like`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.liked).toBe(false);
      expect(response.body.likesCount).toBe(0);
    });
  });
});
