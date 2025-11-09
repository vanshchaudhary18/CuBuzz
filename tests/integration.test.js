const request = require('supertest');
const app = require('../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('./testDbSetup');
const userDAL = require('../src/dal/userDAL');
const postDAL = require('../src/dal/postDAL');
const bcrypt = require('bcryptjs');
const path = require('path');

/**
 * Complete Integration Test Suite
 * Tests the entire user journey from registration to post deletion
 */

describe('Backend API Integration Tests', () => {
  let regularUserToken;
  let adminUserToken;
  let regularUserId;
  let adminUserId;
  let testPostId;
  let testCommentId;

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  describe('Complete User Journey', () => {
    test('Step 1: Register a test user → login → receive JWT', async () => {
      // Register regular user
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser_integration',
          email: 'test@cubuzz.edu',
          password: 'password123',
          department: 'Computer Science',
          interests: ['Programming', 'AI']
        });

      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body._id).toBeDefined();
      expect(registerResponse.body.username).toBe('testuser_integration');
      regularUserId = registerResponse.body._id;

      // Login with registered user
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.token).toBeDefined();
      expect(loginResponse.body.user).toBeDefined();
      expect(loginResponse.body.user.email).toBe('test@cubuzz.edu');
      
      regularUserToken = loginResponse.body.token;
      
      console.log('✓ User registered and logged in successfully');
      console.log('  User ID:', regularUserId);
      console.log('  JWT Token received:', regularUserToken.substring(0, 20) + '...');
    });

    test('Step 2: Create a test post (with image upload emulation)', async () => {
      // First, register and login
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          email: 'test@cubuzz.edu',
          password: 'password123',
          department: 'Computer Science',
          interests: ['Programming', 'AI']
        });

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      regularUserToken = loginResponse.body.token;

      // Create a post (without actual file - multer will handle missing file gracefully)
      const createPostResponse = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .field('contentText', 'This is my first test post on CuBuzz! 🚀')
        .field('hashtags', 'test')
        .field('hashtags', 'cubuzz')
        .field('hashtags', 'integration');

      expect(createPostResponse.status).toBe(201);
      expect(createPostResponse.body.contentText).toBe('This is my first test post on CuBuzz! 🚀');
      expect(createPostResponse.body.hashtags).toEqual(['test', 'cubuzz', 'integration']);
      expect(createPostResponse.body.author).toBeDefined();
      expect(createPostResponse.body.author.username).toBe('testuser');
      expect(createPostResponse.body.likesCount).toBe(0);
      expect(createPostResponse.body.commentsCount).toBe(0);

      testPostId = createPostResponse.body._id;

      console.log('✓ Post created successfully');
      console.log('  Post ID:', testPostId);
      console.log('  Content:', createPostResponse.body.contentText);
      console.log('  Hashtags:', createPostResponse.body.hashtags);
    });

    test('Step 3: Fetch feed for that user → ensure the post appears', async () => {
      // Setup: Register, login, create post
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          email: 'test@cubuzz.edu',
          password: 'password123',
          department: 'Computer Science',
          interests: ['Programming', 'AI']
        });

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      regularUserToken = loginResponse.body.token;

      const createPostResponse = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .field('contentText', 'This is my first test post on CuBuzz! 🚀')
        .field('hashtags', 'test');

      testPostId = createPostResponse.body._id;

      // Fetch feed
      const feedResponse = await request(app)
        .get('/api/posts?filter=recent')
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(feedResponse.status).toBe(200);
      expect(feedResponse.body.posts).toBeInstanceOf(Array);
      expect(feedResponse.body.posts.length).toBeGreaterThan(0);
      
      const myPost = feedResponse.body.posts.find(p => p._id === testPostId);
      expect(myPost).toBeDefined();
      expect(myPost.contentText).toContain('CuBuzz');

      console.log('✓ Feed fetched successfully');
      console.log('  Total posts in feed:', feedResponse.body.posts.length);
      console.log('  Test post found in feed:', myPost ? 'Yes' : 'No');

      // Test department filter
      const deptFeedResponse = await request(app)
        .get('/api/posts?filter=department')
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(deptFeedResponse.status).toBe(200);
      
      console.log('✓ Department feed works');
      console.log('  Posts in department feed:', deptFeedResponse.body.posts.length);

      // Test interests filter
      const interestsFeedResponse = await request(app)
        .get('/api/posts?filter=interests')
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(interestsFeedResponse.status).toBe(200);
      
      console.log('✓ Interests feed works');
      console.log('  Posts in interests feed:', interestsFeedResponse.body.posts.length);
    });

    test('Step 4: Add a comment on the post → verify comment is stored', async () => {
      // Setup: Register, login, create post
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          email: 'test@cubuzz.edu',
          password: 'password123',
          department: 'Computer Science'
        });

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      regularUserToken = loginResponse.body.token;

      const createPostResponse = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .field('contentText', 'Post to comment on');

      testPostId = createPostResponse.body._id;

      // Add comment
      const commentResponse = await request(app)
        .post(`/api/posts/${testPostId}/comments`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          contentText: 'Great post! This is my first comment 👍'
        });

      expect(commentResponse.status).toBe(201);
      expect(commentResponse.body.contentText).toBe('Great post! This is my first comment 👍');
      expect(commentResponse.body.post).toBe(testPostId);
      expect(commentResponse.body.author).toBeDefined();
      expect(commentResponse.body.author.username).toBe('testuser');

      testCommentId = commentResponse.body._id;

      console.log('✓ Comment added successfully');
      console.log('  Comment ID:', testCommentId);
      console.log('  Comment text:', commentResponse.body.contentText);

      // Verify comment is stored - fetch comments
      const getCommentsResponse = await request(app)
        .get(`/api/posts/${testPostId}/comments`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(getCommentsResponse.status).toBe(200);
      expect(getCommentsResponse.body.comments).toBeInstanceOf(Array);
      expect(getCommentsResponse.body.comments.length).toBe(1);
      expect(getCommentsResponse.body.comments[0]._id).toBe(testCommentId);

      console.log('✓ Comment retrieved successfully');
      console.log('  Total comments:', getCommentsResponse.body.comments.length);

      // Verify post comment count increased
      const updatedPostResponse = await request(app)
        .get(`/api/posts/${testPostId}`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(updatedPostResponse.body.commentsCount).toBe(1);

      console.log('✓ Post comment count updated');
      console.log('  Comments count:', updatedPostResponse.body.commentsCount);
    });

    test('Step 5: Like the post → verify like count toggles', async () => {
      // Setup: Register, login, create post
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      regularUserToken = loginResponse.body.token;

      const createPostResponse = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .field('contentText', 'Post to like');

      testPostId = createPostResponse.body._id;

      // Like the post (first time)
      const likeResponse = await request(app)
        .post(`/api/posts/${testPostId}/like`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(likeResponse.status).toBe(200);
      expect(likeResponse.body.liked).toBe(true);
      expect(likeResponse.body.likesCount).toBe(1);

      console.log('✓ Post liked successfully');
      console.log('  Liked:', likeResponse.body.liked);
      console.log('  Likes count:', likeResponse.body.likesCount);

      // Unlike the post (toggle)
      const unlikeResponse = await request(app)
        .post(`/api/posts/${testPostId}/like`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(unlikeResponse.status).toBe(200);
      expect(unlikeResponse.body.liked).toBe(false);
      expect(unlikeResponse.body.likesCount).toBe(0);

      console.log('✓ Post unliked successfully');
      console.log('  Liked:', unlikeResponse.body.liked);
      console.log('  Likes count:', unlikeResponse.body.likesCount);

      // Like again to test toggle works both ways
      const reLikeResponse = await request(app)
        .post(`/api/posts/${testPostId}/like`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(reLikeResponse.status).toBe(200);
      expect(reLikeResponse.body.liked).toBe(true);
      expect(reLikeResponse.body.likesCount).toBe(1);

      console.log('✓ Post re-liked successfully (toggle verified)');
      console.log('  Likes count:', reLikeResponse.body.likesCount);
    });

    test('Step 6: As admin user, delete the post → verify it\'s gone', async () => {
      // Create regular user and post
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      const userLoginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@cubuzz.edu',
          password: 'password123'
        });

      regularUserToken = userLoginResponse.body.token;

      const createPostResponse = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .field('contentText', 'Post to be deleted by admin');

      testPostId = createPostResponse.body._id;

      console.log('✓ Regular user post created');
      console.log('  Post ID:', testPostId);

      // Create admin user
      const adminPassword = await bcrypt.hash('adminpass', 10);
      const adminUser = await userDAL.createUser({
        username: 'admin',
        email: 'admin@cubuzz.edu',
        passwordHash: adminPassword,
        role: 'admin'
      });

      adminUserId = adminUser._id.toString();

      const adminLoginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'admin@cubuzz.edu',
          password: 'adminpass'
        });

      adminUserToken = adminLoginResponse.body.token;

      console.log('✓ Admin user logged in');
      console.log('  Admin ID:', adminUserId);

      // Admin deletes the post
      const deleteResponse = await request(app)
        .delete(`/api/admin/posts/${testPostId}`)
        .set('Authorization', `Bearer ${adminUserToken}`);

      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body.message).toContain('deleted');

      console.log('✓ Post deleted by admin');

      // Verify post is gone
      const getPostResponse = await request(app)
        .get(`/api/posts/${testPostId}`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(getPostResponse.status).toBe(404);

      console.log('✓ Post verified as deleted (404)');

      // Verify post doesn't appear in feed
      const feedResponse = await request(app)
        .get('/api/posts')
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(feedResponse.status).toBe(200);
      const deletedPost = feedResponse.body.posts.find(p => p._id === testPostId);
      expect(deletedPost).toBeUndefined();

      console.log('✓ Post not in feed anymore');
    });

    test('Complete End-to-End Flow: All Steps Together', async () => {
      console.log('\n=== COMPLETE END-TO-END INTEGRATION TEST ===\n');

      // Step 1: Register and Login
      console.log('Step 1: Registering user...');
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'e2e_user',
          email: 'e2e@cubuzz.edu',
          password: 'secure123',
          department: 'Engineering',
          interests: ['Testing', 'Automation']
        });

      expect(registerResponse.status).toBe(201);
      console.log('✓ User registered');

      console.log('Step 1: Logging in...');
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'e2e@cubuzz.edu',
          password: 'secure123'
        });

      expect(loginResponse.status).toBe(200);
      const token = loginResponse.body.token;
      console.log('✓ User logged in, JWT received\n');

      // Step 2: Create Post
      console.log('Step 2: Creating post...');
      const postResponse = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${token}`)
        .field('contentText', 'End-to-end test post! 🧪')
        .field('hashtags', 'e2e')
        .field('hashtags', 'testing');

      expect(postResponse.status).toBe(201);
      const postId = postResponse.body._id;
      console.log('✓ Post created:', postId, '\n');

      // Step 3: Fetch Feed
      console.log('Step 3: Fetching feed...');
      const feedResponse = await request(app)
        .get('/api/posts')
        .set('Authorization', `Bearer ${token}`);

      expect(feedResponse.status).toBe(200);
      expect(feedResponse.body.posts.some(p => p._id === postId)).toBe(true);
      console.log('✓ Post appears in feed\n');

      // Step 4: Add Comment
      console.log('Step 4: Adding comment...');
      const commentResponse = await request(app)
        .post(`/api/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${token}`)
        .send({ contentText: 'E2E comment! 💬' });

      expect(commentResponse.status).toBe(201);
      console.log('✓ Comment added:', commentResponse.body._id, '\n');

      // Step 5: Like Post
      console.log('Step 5: Liking post...');
      const likeResponse = await request(app)
        .post(`/api/posts/${postId}/like`)
        .set('Authorization', `Bearer ${token}`);

      expect(likeResponse.status).toBe(200);
      expect(likeResponse.body.liked).toBe(true);
      console.log('✓ Post liked, count:', likeResponse.body.likesCount, '\n');

      // Step 6: Create Admin and Delete
      console.log('Step 6: Creating admin user...');
      const adminPassword = await bcrypt.hash('adminpass', 10);
      await userDAL.createUser({
        username: 'e2e_admin',
        email: 'e2eadmin@cubuzz.edu',
        passwordHash: adminPassword,
        role: 'admin'
      });

      const adminLoginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'e2eadmin@cubuzz.edu',
          password: 'adminpass'
        });

      const adminToken = adminLoginResponse.body.token;
      console.log('✓ Admin logged in\n');

      console.log('Step 6: Admin deleting post...');
      const deleteResponse = await request(app)
        .delete(`/api/admin/posts/${postId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(deleteResponse.status).toBe(200);
      console.log('✓ Post deleted\n');

      console.log('Step 6: Verifying deletion...');
      const verifyResponse = await request(app)
        .get(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(verifyResponse.status).toBe(404);
      console.log('✓ Post confirmed deleted (404)\n');

      console.log('=== END-TO-END TEST COMPLETE ✓ ===\n');
    });
  });

  describe('Additional Integration Scenarios', () => {
    test('Multiple users interacting with same post', async () => {
      // Create user 1
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'user1',
          email: 'user1@cubuzz.edu',
          password: 'pass1'
        });

      const user1Login = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'user1@cubuzz.edu',
          password: 'pass1'
        });

      const user1Token = user1Login.body.token;

      // Create user 2
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'user2',
          email: 'user2@cubuzz.edu',
          password: 'pass2'
        });

      const user2Login = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'user2@cubuzz.edu',
          password: 'pass2'
        });

      const user2Token = user2Login.body.token;

      // User 1 creates post
      const postResponse = await request(app)
        .post('/api/posts')
        .set('Authorization', `Bearer ${user1Token}`)
        .field('contentText', 'Multi-user test post');

      const postId = postResponse.body._id;

      // User 2 comments
      const commentResponse = await request(app)
        .post(`/api/posts/${postId}/comments`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ contentText: 'User 2 commenting!' });

      expect(commentResponse.status).toBe(201);

      // User 2 likes
      const likeResponse = await request(app)
        .post(`/api/posts/${postId}/like`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(likeResponse.status).toBe(200);
      expect(likeResponse.body.likesCount).toBe(1);

      // User 1 also likes
      const user1LikeResponse = await request(app)
        .post(`/api/posts/${postId}/like`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(user1LikeResponse.status).toBe(200);
      expect(user1LikeResponse.body.likesCount).toBe(2);

      // Verify final state
      const finalPost = await request(app)
        .get(`/api/posts/${postId}`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(finalPost.body.likesCount).toBe(2);
      expect(finalPost.body.commentsCount).toBe(1);

      console.log('✓ Multiple users interaction test passed');
      console.log('  Final likes:', finalPost.body.likesCount);
      console.log('  Final comments:', finalPost.body.commentsCount);
    });

    test('Club creation and event management flow', async () => {
      // Register and login
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'clubuser',
          email: 'club@cubuzz.edu',
          password: 'clubpass'
        });

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'club@cubuzz.edu',
          password: 'clubpass'
        });

      const token = loginResponse.body.token;

      // Create club
      const clubResponse = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Integration Test Club',
          description: 'A club for testing',
          category: 'technology'
        });

      expect(clubResponse.status).toBe(201);
      const clubId = clubResponse.body._id;

      console.log('✓ Club created:', clubId);

      // Create event
      const eventResponse = await request(app)
        .post(`/api/clubs/${clubId}/events`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Integration Test Event',
          description: 'Testing event creation',
          date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          location: 'Test Hall'
        });

      expect(eventResponse.status).toBe(201);
      expect(eventResponse.body.club.events).toHaveLength(1);

      console.log('✓ Event created');
      console.log('  Event:', eventResponse.body.club.events[0].title);

      // Get my clubs
      const myClubsResponse = await request(app)
        .get('/api/clubs/my')
        .set('Authorization', `Bearer ${token}`);

      expect(myClubsResponse.status).toBe(200);
      expect(myClubsResponse.body.clubs).toHaveLength(1);

      console.log('✓ My clubs retrieved:', myClubsResponse.body.clubs.length);
    });

    test('Admin dashboard statistics', async () => {
      // Create multiple users and posts
      for (let i = 1; i <= 3; i++) {
        await request(app)
          .post('/api/auth/register')
          .send({
            username: `statuser${i}`,
            email: `stat${i}@cubuzz.edu`,
            password: 'statpass'
          });

        const login = await request(app)
          .post('/api/auth/login')
          .send({
            email: `stat${i}@cubuzz.edu`,
            password: 'statpass'
          });

        await request(app)
          .post('/api/posts')
          .set('Authorization', `Bearer ${login.body.token}`)
          .field('contentText', `Post by user ${i}`);
      }

      // Create admin
      const adminPassword = await bcrypt.hash('adminpass', 10);
      await userDAL.createUser({
        username: 'statadmin',
        email: 'statadmin@cubuzz.edu',
        passwordHash: adminPassword,
        role: 'admin'
      });

      const adminLogin = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'statadmin@cubuzz.edu',
          password: 'adminpass'
        });

      // Get stats
      const statsResponse = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminLogin.body.token}`);

      expect(statsResponse.status).toBe(200);
      expect(statsResponse.body.stats.totalUsers).toBeGreaterThanOrEqual(4);
      expect(statsResponse.body.stats.totalPosts).toBeGreaterThanOrEqual(3);

      console.log('✓ Admin stats retrieved');
      console.log('  Total users:', statsResponse.body.stats.totalUsers);
      console.log('  Total posts:', statsResponse.body.stats.totalPosts);
      console.log('  Total clubs:', statsResponse.body.stats.totalClubs);
      console.log('  Total comments:', statsResponse.body.stats.totalComments);
    });
  });
});
