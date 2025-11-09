/**
 * Integration Test: Club Creation and Management
 * Tests: POST /api/clubs - Create club, GET /api/clubs - List clubs
 * Validates: Club saved in DB, appears in GET /api/clubs, response time < 500ms
 */

const request = require('supertest');
const app = require('../../src/app');
const { setupTestDB, teardownTestDB, clearTestDB } = require('../testDbSetup');
const { PerformanceTracker } = require('../helpers/performance');
const userDAL = require('../../src/dal/userDAL');
const clubDAL = require('../../src/dal/clubDAL');
const bcrypt = require('bcryptjs');

describe('Integration: Club Creation and Management', () => {
  let authToken;
  let testUser;
  let secondUserToken;
  let secondUser;
  const performanceTracker = new PerformanceTracker();

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
    performanceTracker.printSummary();
  });

  beforeEach(async () => {
    await clearTestDB();

    // Create test user 1
    const hashedPassword = await bcrypt.hash('clubpass123', 10);
    testUser = await userDAL.createUser({
      username: 'clubcreator',
      email: 'club@cubuzz.edu',
      passwordHash: hashedPassword,
      department: 'Computer Science',
      interests: ['Technology', 'Leadership']
    });

    // Login user 1
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'club@cubuzz.edu',
        password: 'clubpass123'
      });

    authToken = loginResponse.body.token;

    // Create test user 2
    const hashedPassword2 = await bcrypt.hash('member123', 10);
    secondUser = await userDAL.createUser({
      username: 'clubmember',
      email: 'member@cubuzz.edu',
      passwordHash: hashedPassword2
    });

    // Login user 2
    const loginResponse2 = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'member@cubuzz.edu',
        password: 'member123'
      });

    secondUserToken = loginResponse2.body.token;
  });

  describe('POST /api/clubs - Create Club', () => {
    test('should create club and return 201 with club data', async () => {
      const clubData = {
        name: 'CuBuzz Tech Club',
        description: 'A community for tech enthusiasts to learn, share, and build amazing projects together!',
        category: 'technology'
      };

      const startTime = Date.now();
      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send(clubData);
      const duration = Date.now() - startTime;
      performanceTracker.add('POST /api/clubs', duration);

      // Assert response
      expect(response.status).toBe(201);
      expect(response.body).toBeDefined();
      expect(response.body.name).toBe(clubData.name);
      expect(response.body.description).toBe(clubData.description);
      expect(response.body.category).toBe('technology');
      expect(response.body.creator).toBeDefined();
      expect(response.body.creator._id).toBe(testUser._id.toString());
      expect(response.body.members).toBeInstanceOf(Array);
      expect(response.body.members.length).toBe(1); // Creator is auto-member
      expect(response.body.members[0]._id).toBe(testUser._id.toString());

      // Assert performance (< 500ms)
      expect(duration).toBeLessThan(500);
      console.log(`⚡ Club creation: ${duration}ms`);

      // Verify club is saved in database
      const savedClub = await clubDAL.getClubById(response.body._id);
      expect(savedClub).toBeDefined();
      expect(savedClub.name).toBe(clubData.name);
      expect(savedClub.creator.toString()).toBe(testUser._id.toString());

      console.log('✅ Club created successfully:');
      console.log('   Club ID:', response.body._id);
      console.log('   Name:', response.body.name);
      console.log('   Category:', response.body.category);
      console.log('   Members:', response.body.members.length);
    });

    test('should create club with all valid categories', async () => {
      const categories = ['academic', 'sports', 'arts', 'technology', 'social', 'cultural', 'other'];
      const createdClubs = [];

      for (const category of categories) {
        const response = await request(app)
          .post('/api/clubs')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            name: `${category.charAt(0).toUpperCase() + category.slice(1)} Club`,
            description: `A club for ${category} activities`,
            category: category
          });

        expect(response.status).toBe(201);
        expect(response.body.category).toBe(category);
        createdClubs.push(response.body);
      }

      expect(createdClubs.length).toBe(categories.length);
      console.log(`✅ Created clubs in all ${categories.length} categories`);
    });

    test('should normalize uppercase category to lowercase', async () => {
      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Sports Club',
          description: 'For sports lovers',
          category: 'SPORTS' // Uppercase
        });

      expect(response.status).toBe(201);
      expect(response.body.category).toBe('sports'); // Should be normalized to lowercase

      console.log('✅ Category normalized to lowercase');
    });

    test('should reject club with invalid category', async () => {
      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Invalid Club',
          description: 'Testing invalid category',
          category: 'invalid_category'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for invalid category');
    });

    test('should reject club with name shorter than 3 characters', async () => {
      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'AB',
          description: 'Short name test',
          category: 'technology'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for name too short');
    });

    test('should reject club with name longer than 100 characters', async () => {
      const longName = 'a'.repeat(101);

      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: longName,
          description: 'Long name test',
          category: 'technology'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for name too long');
    });

    test('should reject club with description shorter than 10 characters', async () => {
      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Club',
          description: 'Short',
          category: 'technology'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for description too short');
    });

    test('should reject club with description longer than 2000 characters', async () => {
      const longDescription = 'a'.repeat(2001);

      const response = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Club',
          description: longDescription,
          category: 'technology'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);

      console.log('✅ Validation error for description too long');
    });

    test('should reject club creation without authentication', async () => {
      const response = await request(app)
        .post('/api/clubs')
        .send({
          name: 'Unauthorized Club',
          description: 'Trying without auth',
          category: 'technology'
        });

      expect(response.status).toBe(403);

      console.log('✅ Authentication required for club creation');
    });

    test('should create multiple clubs by same user', async () => {
      const clubs = [
        { name: 'Tech Club', description: 'For tech lovers', category: 'technology' },
        { name: 'Art Club', description: 'For artists and creatives', category: 'arts' },
        { name: 'Sports Club', description: 'For athletes and fitness enthusiasts', category: 'sports' }
      ];

      const createdClubs = [];

      for (const clubData of clubs) {
        const response = await request(app)
          .post('/api/clubs')
          .set('Authorization', `Bearer ${authToken}`)
          .send(clubData);

        expect(response.status).toBe(201);
        createdClubs.push(response.body);
      }

      expect(createdClubs.length).toBe(3);

      // Verify all clubs are in database
      const userClubs = await clubDAL.getClubsByCreator(testUser._id);
      expect(userClubs.length).toBeGreaterThanOrEqual(3);

      console.log(`✅ ${createdClubs.length} clubs created by same user`);
    });
  });

  describe('GET /api/clubs - List All Clubs', () => {
    test('should retrieve created club in clubs list', async () => {
      // Create a club first
      const createResponse = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Retrievable Club',
          description: 'This club should appear in the list',
          category: 'technology'
        });

      const clubId = createResponse.body._id;

      // Get all clubs
      const startTime = Date.now();
      const listResponse = await request(app)
        .get('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`);
      const duration = Date.now() - startTime;
      performanceTracker.add('GET /api/clubs', duration);

      // Assert response
      expect(listResponse.status).toBe(200);
      expect(listResponse.body.clubs).toBeInstanceOf(Array);
      expect(listResponse.body.clubs.length).toBeGreaterThan(0);

      // Find the created club
      const foundClub = listResponse.body.clubs.find(c => c._id === clubId);
      expect(foundClub).toBeDefined();
      expect(foundClub.name).toBe('Retrievable Club');
      expect(foundClub.category).toBe('technology');

      // Assert performance (< 500ms)
      expect(duration).toBeLessThan(500);
      console.log(`⚡ Clubs list fetch: ${duration}ms`);

      console.log('✅ Club appears in clubs list');
      console.log('   Total clubs:', listResponse.body.clubs.length);
      console.log('   Found club:', foundClub.name);
    });

    test('should retrieve multiple clubs created by different users', async () => {
      // User 1 creates a club
      await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'User 1 Club',
          description: 'Created by first user',
          category: 'technology'
        });

      // User 2 creates a club
      await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${secondUserToken}`)
        .send({
          name: 'User 2 Club',
          description: 'Created by second user',
          category: 'sports'
        });

      // Get all clubs (as user 1)
      const listResponse = await request(app)
        .get('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`);

      expect(listResponse.status).toBe(200);
      expect(listResponse.body.clubs.length).toBeGreaterThanOrEqual(2);

      const user1Club = listResponse.body.clubs.find(c => c.name === 'User 1 Club');
      const user2Club = listResponse.body.clubs.find(c => c.name === 'User 2 Club');

      expect(user1Club).toBeDefined();
      expect(user2Club).toBeDefined();

      console.log('✅ Multiple clubs by different users retrieved');
      console.log('   Total clubs:', listResponse.body.clubs.length);
    });

    test('should filter clubs by category', async () => {
      // Create clubs in different categories
      await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Tech Club 1',
          description: 'Technology focused',
          category: 'technology'
        });

      await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Sports Club 1',
          description: 'Sports focused',
          category: 'sports'
        });

      // Filter by technology
      const techResponse = await request(app)
        .get('/api/clubs?category=technology')
        .set('Authorization', `Bearer ${authToken}`);

      expect(techResponse.status).toBe(200);
      expect(techResponse.body.clubs.length).toBeGreaterThan(0);
      
      // All results should be technology category
      techResponse.body.clubs.forEach(club => {
        expect(club.category).toBe('technology');
      });

      console.log('✅ Category filter works');
      console.log('   Technology clubs:', techResponse.body.clubs.length);
    });

    test('should return empty array when no clubs exist', async () => {
      const listResponse = await request(app)
        .get('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`);

      expect(listResponse.status).toBe(200);
      expect(listResponse.body.clubs).toBeInstanceOf(Array);
      expect(listResponse.body.clubs.length).toBe(0);

      console.log('✅ Empty array returned when no clubs exist');
    });

    test('should require authentication for listing clubs', async () => {
      const response = await request(app)
        .get('/api/clubs');

      expect(response.status).toBe(403);

      console.log('✅ Authentication required for clubs list');
    });
  });

  describe('GET /api/clubs/:id - Get Specific Club', () => {
    test('should retrieve specific club by ID', async () => {
      // Create club
      const createResponse = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Specific Club',
          description: 'Testing specific club retrieval',
          category: 'technology'
        });

      const clubId = createResponse.body._id;

      // Get specific club
      const startTime = Date.now();
      const getResponse = await request(app)
        .get(`/api/clubs/${clubId}`)
        .set('Authorization', `Bearer ${authToken}`);
      const duration = Date.now() - startTime;

      expect(getResponse.status).toBe(200);
      expect(getResponse.body._id).toBe(clubId);
      expect(getResponse.body.name).toBe('Specific Club');
      expect(getResponse.body.description).toContain('Testing');

      // Performance check
      expect(duration).toBeLessThan(500);
      console.log(`⚡ Get club by ID: ${duration}ms`);
    });

    test('should return 404 for non-existent club', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .get(`/api/clubs/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);

      console.log('✅ 404 returned for non-existent club');
    });
  });

  describe('GET /api/clubs/my - Get My Clubs', () => {
    test('should retrieve clubs created by current user', async () => {
      // Create 2 clubs
      await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'My Club 1',
          description: 'First club I created',
          category: 'technology'
        });

      await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'My Club 2',
          description: 'Second club I created',
          category: 'arts'
        });

      // Get my clubs
      const myClubsResponse = await request(app)
        .get('/api/clubs/my')
        .set('Authorization', `Bearer ${authToken}`);

      expect(myClubsResponse.status).toBe(200);
      expect(myClubsResponse.body.clubs).toBeInstanceOf(Array);
      expect(myClubsResponse.body.clubs.length).toBeGreaterThanOrEqual(2);

      // All clubs should be created by testUser
      myClubsResponse.body.clubs.forEach(club => {
        expect(club.creator._id).toBe(testUser._id.toString());
      });

      console.log('✅ My clubs retrieved');
      console.log('   Total my clubs:', myClubsResponse.body.clubs.length);
    });
  });

  describe('Performance Benchmarks - Club Operations', () => {
    test('should create 10 clubs and average < 500ms', async () => {
      const durations = [];

      for (let i = 1; i <= 10; i++) {
        const startTime = Date.now();

        const response = await request(app)
          .post('/api/clubs')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            name: `Benchmark Club ${i}`,
            description: `Club number ${i} for performance testing`,
            category: 'technology'
          });

        const duration = Date.now() - startTime;
        durations.push(duration);

        expect(response.status).toBe(201);
      }

      const avgDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
      const maxDuration = Math.max(...durations);
      const minDuration = Math.min(...durations);

      expect(avgDuration).toBeLessThan(500);

      console.log('📊 Club Creation Benchmark (10 clubs):');
      console.log(`   Average: ${Math.round(avgDuration)}ms`);
      console.log(`   Min: ${minDuration}ms`);
      console.log(`   Max: ${maxDuration}ms`);
      console.log(`   All under 500ms: ${durations.every(d => d < 500) ? 'YES ✅' : 'NO ❌'}`);
    });

    test('should list clubs efficiently with varying sizes', async () => {
      // Create 5 clubs
      for (let i = 1; i <= 5; i++) {
        await request(app)
          .post('/api/clubs')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            name: `Club ${i}`,
            description: `Description for club ${i}`,
            category: 'technology'
          });
      }

      // Measure list performance
      const durations = [];
      for (let i = 0; i < 5; i++) {
        const startTime = Date.now();
        const response = await request(app)
          .get('/api/clubs')
          .set('Authorization', `Bearer ${authToken}`);
        const duration = Date.now() - startTime;
        durations.push(duration);

        expect(response.status).toBe(200);
      }

      const avgDuration = durations.reduce((sum, d) => sum + d, 0) / durations.length;
      expect(avgDuration).toBeLessThan(500);

      console.log('📊 Clubs List Benchmark (5 requests):');
      console.log(`   Average: ${Math.round(avgDuration)}ms`);
      console.log(`   Total clubs in DB: 5`);
    });
  });

  describe('Complete Club Workflow', () => {
    test('should create club → list clubs → get specific club', async () => {
      console.log('\n=== COMPLETE CLUB WORKFLOW ===\n');
      const durations = {};

      // Step 1: Create club
      console.log('Step 1: Creating club...');
      const createStart = Date.now();
      const createResponse = await request(app)
        .post('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Complete Workflow Club',
          description: 'Testing the complete club creation and retrieval workflow',
          category: 'technology'
        });
      durations.create = Date.now() - createStart;

      expect(createResponse.status).toBe(201);
      const clubId = createResponse.body._id;
      console.log(`✅ Club created in ${durations.create}ms`);
      console.log('   Club ID:', clubId);

      // Step 2: List all clubs
      console.log('\nStep 2: Listing all clubs...');
      const listStart = Date.now();
      const listResponse = await request(app)
        .get('/api/clubs')
        .set('Authorization', `Bearer ${authToken}`);
      durations.list = Date.now() - listStart;

      expect(listResponse.status).toBe(200);
      expect(listResponse.body.clubs.some(c => c._id === clubId)).toBe(true);
      console.log(`✅ Clubs listed in ${durations.list}ms`);
      console.log('   Total clubs:', listResponse.body.clubs.length);

      // Step 3: Get specific club
      console.log('\nStep 3: Getting specific club...');
      const getStart = Date.now();
      const getResponse = await request(app)
        .get(`/api/clubs/${clubId}`)
        .set('Authorization', `Bearer ${authToken}`);
      durations.get = Date.now() - getStart;

      expect(getResponse.status).toBe(200);
      expect(getResponse.body._id).toBe(clubId);
      console.log(`✅ Club retrieved in ${durations.get}ms`);

      // Performance validation
      Object.values(durations).forEach(d => {
        expect(d).toBeLessThan(500);
      });

      const totalDuration = Object.values(durations).reduce((sum, d) => sum + d, 0);
      console.log('\n📊 Workflow Performance:');
      console.log(`   Create: ${durations.create}ms`);
      console.log(`   List: ${durations.list}ms`);
      console.log(`   Get: ${durations.get}ms`);
      console.log(`   Total: ${totalDuration}ms`);
      console.log('\n=== WORKFLOW COMPLETE ✅ ===\n');
    });
  });
});
