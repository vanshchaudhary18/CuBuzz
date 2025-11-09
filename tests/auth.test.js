const request = require('supertest');
const app = require('../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('./testDbSetup');

describe('Auth API', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  describe('Registration', () => {
    test('Registers a user with username, email and password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'alice123',
          name: 'Alice Smith',
          email: 'alice@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('_id');
      expect(res.body).toHaveProperty('username', 'alice123');
      expect(res.body).toHaveProperty('email', 'alice@example.com');
      expect(res.body).not.toHaveProperty('passwordHash'); // password hash should not be returned
    });

    test('Returns 400 when required fields are missing', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com' });

      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('message');
    });

    test('Returns 409 when email is already in use', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'user1',
          name: 'User One',
          email: 'duplicate@example.com',
          password: 'pass123'
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'user2',
          name: 'User Two',
          email: 'duplicate@example.com',
          password: 'pass456'
        });

      expect(res.statusCode).toBe(409);
      expect(res.body).toHaveProperty('message', 'Email already in use');
    });

    test('Returns 409 when username is already in use', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'sameuser',
          email: 'user1@example.com',
          password: 'pass123'
        });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'sameuser',
          email: 'user2@example.com',
          password: 'pass456'
        });

      expect(res.statusCode).toBe(409);
      expect(res.body).toHaveProperty('message', 'Username already in use');
    });
  });

  describe('Login', () => {
    beforeEach(async () => {
      // Register a test user before each login test
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'testuser',
          name: 'Test User',
          email: 'test@example.com',
          password: 'correctpassword'
        });
    });

    test('Attempts login with correct credentials → expect token and 200 OK', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'correctpassword'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(typeof res.body.token).toBe('string');
      expect(res.body.token.length).toBeGreaterThan(0);
    });

    test('Attempts login with wrong password → expect 401 Unauthorized', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body).toHaveProperty('message', 'Invalid credentials');
    });

    test('Returns 401 when email does not exist', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'anypassword'
        });

      expect(res.statusCode).toBe(401);
      expect(res.body).toHaveProperty('message', 'Invalid credentials');
    });

    test('Returns 400 when credentials are missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com' });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('Protected Routes', () => {
    let validToken;

    beforeEach(async () => {
      // Register and login to get a valid token
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'protecteduser',
          name: 'Protected User',
          email: 'protected@example.com',
          password: 'securepass'
        });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'protected@example.com',
          password: 'securepass'
        });

      validToken = loginRes.body.token;
    });

    test('Attempts access to a protected route without token → expect 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/protected');

      expect(res.statusCode).toBe(403);
      expect(res.body).toHaveProperty('message', 'No token provided');
    });

    test('Returns 200 and user info when accessing protected route with valid token', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', `Bearer ${validToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('message', 'Protected route');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).toHaveProperty('id');
      expect(res.body.user).toHaveProperty('role', 'user');
    });

    test('Returns 401 when token is invalid', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', 'Bearer invalidtoken123');

      expect(res.statusCode).toBe(401);
      expect(res.body).toHaveProperty('message', 'Invalid token');
    });

    test('Returns 403 when authorization header is malformed', async () => {
      const res = await request(app)
        .get('/api/protected')
        .set('Authorization', 'InvalidFormat');

      expect(res.statusCode).toBe(403);
    });
  });
});
