const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import database config
const { connectDB, disconnectDB } = require('./src/config/database');

// Import models
const User = require('./src/models/User');
const Post = require('./src/models/Post');

// Specific users to create
const SPECIFIC_USERS = [
  {
    username: 'aarav.sharma',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@cuchd.in',
    password: 'Password123!',
    bio: 'Cybersecurity enthusiast and ethical hacker. Always learning new security techniques.',
    department: 'CyberSec',
    interests: ['Cybersecurity', 'Ethical Hacking', 'Network Security', 'Penetration Testing'],
    post: {
      contentText: 'Just joined the new Ethical Hacking Club at CU! #hacking #CUlife',
      hashtags: ['hacking', 'CUlife']
    }
  },
  {
    username: 'meera.patel',
    name: 'Meera Patel',
    email: 'meera.patel@cuchd.in',
    password: 'Password123!',
    bio: 'AI and Robotics enthusiast. Passionate about machine learning and automation.',
    department: 'AIML',
    interests: ['AI', 'Robotics', 'Machine Learning', 'Deep Learning'],
    post: {
      contentText: 'Our AI Innovators club is organizing a workshop next week! #AI #CUevents',
      hashtags: ['AI', 'CUevents']
    }
  }
];

async function createSpecificUsers() {
  try {
    console.log('🌱 Creating Specific CuBuzz Users...\n');
    console.log('='.repeat(60));
    
    // Connect to database
    await connectDB();
    console.log('✅ MongoDB Connected\n');
    
    const createdUsers = [];
    const createdPosts = [];
    
    // Create each user
    for (const userData of SPECIFIC_USERS) {
      console.log(`\n📝 Creating user: ${userData.name}`);
      console.log('-'.repeat(60));
      
      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email });
      
      let user;
      if (existingUser) {
        console.log(`   ⚠️  User already exists: ${userData.email}`);
        console.log(`   ℹ️  Using existing user ID: ${existingUser._id}`);
        user = existingUser;
      } else {
        // Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(userData.password, salt);
        
        // Create user
        user = new User({
          username: userData.username,
          name: userData.name,
          email: userData.email,
          passwordHash: passwordHash,
          bio: userData.bio,
          department: userData.department,
          interests: userData.interests,
          role: 'user',
          avatarUrl: '',
        });
        
        await user.save();
        console.log(`   ✅ Created user: ${user.name}`);
        console.log(`      Email: ${user.email}`);
        console.log(`      Username: ${user.username}`);
        console.log(`      Department: ${user.department}`);
        console.log(`      Interests: ${user.interests.join(', ')}`);
        createdUsers.push(user);
      }
      
      // Create post
      console.log(`\n   📄 Creating post...`);
      const post = new Post({
        author: user._id,
        contentText: userData.post.contentText,
        imageUrl: '',
        hashtags: userData.post.hashtags,
        mentions: [],
        likesCount: 0,
        commentsCount: 0,
      });
      
      await post.save();
      console.log(`   ✅ Created post: "${userData.post.contentText.substring(0, 50)}..."`);
      console.log(`      Hashtags: ${userData.post.hashtags.map(h => '#' + h).join(' ')}`);
      createdPosts.push(post);
    }
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 CREATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`👥 Users Created:  ${createdUsers.length}`);
    console.log(`📝 Posts Created:  ${createdPosts.length}`);
    console.log('='.repeat(60));
    
    console.log('\n📋 User Details:');
    SPECIFIC_USERS.forEach(u => {
      console.log(`\n   👤 ${u.name}`);
      console.log(`      Email: ${u.email}`);
      console.log(`      Password: ${u.password}`);
      console.log(`      Interest: ${u.interests.join(', ')}`);
      console.log(`      Post: "${u.post.contentText}"`);
    });
    
    console.log('\n✅ Specific users created successfully!\n');
    
    // Disconnect from database
    await disconnectDB();
    console.log('🔌 Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Creation failed:', error);
    await disconnectDB();
    process.exit(1);
  }
}

// Run the script
createSpecificUsers();
