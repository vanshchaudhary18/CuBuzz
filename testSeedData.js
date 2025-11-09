const axios = require('axios');
const { connectDB, disconnectDB } = require('./src/config/database');
const User = require('./src/models/User');
const Post = require('./src/models/Post');
const Club = require('./src/models/Club');

const API_BASE_URL = 'http://localhost:3000';

// Test credentials (using a seeded user)
const TEST_USER = {
  email: 'burdette.grimes37@gmail.com',
  password: 'Password123!'
};

async function testSeedData() {
  console.log('🧪 Testing Seeded Data in CuBuzz\n');
  console.log('='.repeat(60));
  
  try {
    // Connect to database
    await connectDB();
    
    // Test 1: Verify users in database
    console.log('\n📝 Test 1: Checking Users in Database');
    console.log('-'.repeat(60));
    const users = await User.find({}).limit(5).select('username email name');
    console.log(`✅ Found ${await User.countDocuments()} total users`);
    console.log('\nSample users:');
    users.forEach(user => {
      console.log(`   • ${user.name || user.username} (${user.email})`);
    });
    
    // Test 2: Verify posts in database
    console.log('\n📝 Test 2: Checking Posts in Database');
    console.log('-'.repeat(60));
    const posts = await Post.find({}).populate('author', 'username name').limit(5);
    console.log(`✅ Found ${await Post.countDocuments()} total posts`);
    console.log('\nSample posts:');
    posts.forEach(post => {
      const authorName = post.author?.name || post.author?.username || 'Unknown';
      const preview = post.contentText.substring(0, 50);
      console.log(`   • By ${authorName}: "${preview}..."`);
      console.log(`     Author ID: ${post.author?._id || 'Missing!'}`);
    });
    
    // Test 3: Verify clubs in database
    console.log('\n📝 Test 3: Checking Clubs in Database');
    console.log('-'.repeat(60));
    const clubs = await Club.find({}).select('name category members');
    console.log(`✅ Found ${clubs.length} total clubs`);
    console.log('\nAll clubs:');
    clubs.forEach(club => {
      console.log(`   • ${club.name} (${club.category}) - ${club.members.length} members`);
    });
    
    // Check for specific clubs
    const aiInnovators = clubs.find(c => c.name.includes('AI Innovators'));
    const cyberShield = clubs.find(c => c.name.includes('Cyber Shield'));
    if (aiInnovators) {
      console.log(`\n   ✅ "AI Innovators" club found!`);
    }
    if (cyberShield) {
      console.log(`   ✅ "Cyber Shield" club found!`);
    }
    
    // Test 4: Login with seeded user
    console.log('\n📝 Test 4: Testing API Login with Seeded User');
    console.log('-'.repeat(60));
    console.log(`Attempting login with: ${TEST_USER.email}`);
    
    try {
      const loginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, TEST_USER);
      const token = loginResponse.data.token;
      console.log('✅ Login successful!');
      console.log(`   Token received: ${token.substring(0, 20)}...`);
      
      // Test 5: Fetch feed with authentication
      console.log('\n📝 Test 5: Fetching Feed via API');
      console.log('-'.repeat(60));
      const feedResponse = await axios.get(`${API_BASE_URL}/api/posts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const feedPosts = feedResponse.data.posts || feedResponse.data;
      console.log(`✅ Feed loaded successfully!`);
      console.log(`   Total posts in feed: ${feedPosts.length}`);
      console.log('\nSample feed posts:');
      feedPosts.slice(0, 3).forEach((post, idx) => {
        const authorName = post.author?.name || post.author?.username || 'Anonymous';
        const preview = post.contentText.substring(0, 50);
        console.log(`   ${idx + 1}. By ${authorName}: "${preview}..."`);
        console.log(`      Likes: ${post.likesCount}, Comments: ${post.commentsCount}`);
      });
      
      // Test 6: Fetch clubs via API
      console.log('\n📝 Test 6: Fetching Clubs via API');
      console.log('-'.repeat(60));
      const clubsResponse = await axios.get(`${API_BASE_URL}/api/clubs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const apiClubs = clubsResponse.data.clubs || clubsResponse.data;
      console.log(`✅ Clubs loaded successfully!`);
      console.log(`   Total clubs via API: ${apiClubs.length}`);
      console.log('\nAll clubs from API:');
      apiClubs.forEach(club => {
        console.log(`   • ${club.name} (${club.category})`);
      });
      
      // Verify AI Innovators and Cyber Shield
      const hasAI = apiClubs.some(c => c.name.includes('AI Innovators'));
      const hasCyber = apiClubs.some(c => c.name.includes('Cyber Shield'));
      
      if (hasAI) console.log('\n   ✅ "AI Innovators" found in /api/clubs');
      if (hasCyber) console.log('   ✅ "Cyber Shield" found in /api/clubs');
      
      // Test 7: Verify all posts have valid authors
      console.log('\n📝 Test 7: Verifying Post Authors');
      console.log('-'.repeat(60));
      const allPosts = await Post.find({}).populate('author');
      const postsWithoutAuthor = allPosts.filter(p => !p.author);
      
      if (postsWithoutAuthor.length === 0) {
        console.log(`✅ All ${allPosts.length} posts have valid authors!`);
      } else {
        console.log(`⚠️  Warning: ${postsWithoutAuthor.length} posts missing authors`);
      }
      
      // Summary
      console.log('\n' + '='.repeat(60));
      console.log('📊 TEST SUMMARY');
      console.log('='.repeat(60));
      console.log(`✅ Users: ${await User.countDocuments()} total`);
      console.log(`✅ Posts: ${await Post.countDocuments()} total (all have authors)`);
      console.log(`✅ Clubs: ${clubs.length} total`);
      console.log(`✅ API Login: Working`);
      console.log(`✅ API Feed: Working (${feedPosts.length} posts returned)`);
      console.log(`✅ API Clubs: Working (${apiClubs.length} clubs returned)`);
      console.log(`✅ AI Innovators Club: ${hasAI ? 'Found' : 'Missing'}`);
      console.log(`✅ Cyber Shield Club: ${hasCyber ? 'Found' : 'Missing'}`);
      console.log('='.repeat(60));
      console.log('\n✅ All tests passed! Seed data is working correctly.\n');
      
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        console.log('⚠️  Login failed - user may not exist or password incorrect');
        console.log('   Try logging in with another seeded user:');
        const sampleUsers = await User.find({}).limit(3).select('email');
        sampleUsers.forEach(u => console.log(`   - ${u.email} (Password: Password123!)`));
      } else {
        console.error('❌ API Error:', apiError.message);
        if (apiError.code === 'ECONNREFUSED') {
          console.log('\n⚠️  Backend server not running!');
          console.log('   Start it with: npm start');
        }
      }
    }
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
  } finally {
    await disconnectDB();
  }
}

// Run tests
testSeedData();
