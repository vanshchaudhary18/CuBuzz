const request = require('supertest');
const app = require('../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('./testDbSetup');
const userDAL = require('../src/dal/userDAL');
const clubDAL = require('../src/dal/clubDAL');
const bcrypt = require('bcryptjs');

let testUser;
let authToken;
let testClub;

describe('Club API Tests', () => {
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
      department: 'Computer Science'
    });

    // Login to get token
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@cubuzz.edu',
        password: 'password123'
      });
    
    authToken = response.body.token;

    // Create a test club
    testClub = await clubDAL.createClub({
      name: 'Test Club',
      description: 'A test club',
      category: 'academic',
      creatorId: testUser._id
    });
  });

  describe('GET /api/clubs', () => {
    test('should get all clubs', async () => {
      const response = await request(app)
        .get('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.clubs).toBeInstanceOf(Array);
      expect(response.body.clubs.length).toBeGreaterThan(0);
    });

    test('should filter clubs by category', async () => {
      const response = await request(app)
        .get('/api/clubs?category=academic')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.clubs).toBeInstanceOf(Array);
      if (response.body.clubs.length > 0) {
        expect(response.body.clubs[0].category).toBe('academic');
      }
    });

    test('should require authentication', async () => {
      const response = await request(app)
        .get('/api/clubs');

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/clubs', () => {
    test('should create a new club', async () => {
      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'New Club',
          description: 'A new club for testing',
          category: 'sports'
        });

      expect(response.status).toBe(201);
      expect(response.body.name).toBe('New Club');
      expect(response.body.category).toBe('sports');
      expect(response.body.members).toBeInstanceOf(Array);
      expect(response.body.members.length).toBe(1); // Creator is added as admin
    });

    test('should reject club without required fields', async () => {
      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Incomplete Club'
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/clubs/:id', () => {
    test('should get a specific club', async () => {
      const response = await request(app)
        .get(`/api/clubs/${testClub._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body._id).toBe(testClub._id.toString());
      expect(response.body.name).toBe('Test Club');
    });

    test('should return 404 for non-existent club', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/clubs/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/clubs/:id/join', () => {
    test('should join a club', async () => {
      // Create another user
      const hashedPassword = await bcrypt.hash('password456', 10);
      const newUser = await userDAL.createUser({
        username: 'newuser',
        email: 'new@cubuzz.edu',
        passwordHash: hashedPassword
      });

      // Login as new user
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'new@cubuzz.edu',
          password: 'password456'
        });

      const newToken = loginResponse.body.token;

      const response = await request(app)
        .post(`/api/clubs/${testClub._id}/join`)
        .set('Authorization', `Bearer ${newToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('joined');
      expect(response.body.club.members.length).toBe(2); // Creator + new member
    });

    test('should not allow joining same club twice', async () => {
      // Join first time
      await request(app)
        .post(`/api/clubs/${testClub._id}/join`)
        .set('Authorization', `Bearer ${authToken}`);

      // Try joining again
      const response = await request(app)
        .post(`/api/clubs/${testClub._id}/join`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(409);
      expect(response.body.message).toContain('already');
    });
  });

  describe('POST /api/clubs/:id/leave', () => {
    test('should leave a club', async () => {
      const response = await request(app)
        .post(`/api/clubs/${testClub._id}/leave`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('left');
    });
  });

  describe('POST /api/clubs/:id/events', () => {
    test('should create event for club', async () => {
      const eventDate = new Date();
      eventDate.setDate(eventDate.getDate() + 7); // 7 days from now

      const response = await request(app)
        .post(`/api/clubs/${testClub._id}/events`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Test Event',
          description: 'An event for testing',
          date: eventDate.toISOString(),
          location: 'Main Campus'
        });

      expect(response.status).toBe(201);
      expect(response.body.message).toContain('Event created');
      expect(response.body.club.events.length).toBe(1);
      expect(response.body.club.events[0].title).toBe('Test Event');
    });

    test('should reject event without required fields', async () => {
      const response = await request(app)
        .post(`/api/clubs/${testClub._id}/events`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Event without title and date'
        });

      expect(response.status).toBe(400);
    });

    test('should reject event from non-member', async () => {
      // Create another user who is not a member
      const hashedPassword = await bcrypt.hash('password789', 10);
      const outsider = await userDAL.createUser({
        username: 'outsider',
        email: 'outsider@cubuzz.edu',
        passwordHash: hashedPassword
      });

      // Login as outsider
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'outsider@cubuzz.edu',
          password: 'password789'
        });

      const outsiderToken = loginResponse.body.token;

      const response = await request(app)
        .post(`/api/clubs/${testClub._id}/events`)
        .set('Authorization', `Bearer ${outsiderToken}`)
        .send({
          title: 'Unauthorized Event',
          date: new Date().toISOString()
        });

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/clubs/my', () => {
    test('should get user\'s clubs', async () => {
      const response = await request(app)
        .get('/api/clubs/my')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.clubs).toBeInstanceOf(Array);
      expect(response.body.clubs.length).toBeGreaterThan(0);
      expect(response.body.clubs[0].name).toBe('Test Club');
    });
  });
});
