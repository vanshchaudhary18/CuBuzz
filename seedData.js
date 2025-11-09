const bcrypt = require('bcryptjs');
const { faker } = require('@faker-js/faker');
require('dotenv').config();

// ⚠️ SAFETY CHECK: Only allow seeding in development mode
if (process.env.NODE_ENV === 'production') {
  console.error('❌ ERROR: Cannot run seed script in production mode!');
  console.error('   This would overwrite production data.');
  console.error('   Set NODE_ENV=development to run seeding.\n');
  process.exit(1);
}

// Import database config
const { connectDB, disconnectDB, clearDatabase } = require('./src/config/database');

// Import models
const User = require('./src/models/User');
const Post = require('./src/models/Post');
const Club = require('./src/models/Club');
const Comment = require('./src/models/Comment');
const Like = require('./src/models/Like');

// Configuration
const NUM_USERS = 30;  // More users for variety
const NUM_POSTS = 100; // Lots of posts for infinite scroll
const NUM_CLUBS = 2;

// Departments and interests arrays
const DEPARTMENTS = ['CSE', 'AIML', 'CyberSec', 'ECE', 'IT', 'Mechanical', 'Civil'];
const INTERESTS = ['hacking', 'programming', 'AI', 'sports', 'events', 'music', 'art', 'gaming'];
const HASHTAGS = ['#coding', '#hacking', '#CUevents', '#AI', '#programming', '#cybersecurity', '#tech', '#innovation'];

// Sample images for different hashtags (using placeholder services)
const HASHTAG_IMAGES = {
  'coding': [
    'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800',
    'https://images.unsplash.com/photo-1542831371-29b0f74f9713?w=800',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800',
  ],
  'hacking': [
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800',
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800',
    'https://images.unsplash.com/photo-1510511459019-5dda7724fd87?w=800',
  ],
  'ai': [
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800',
    'https://images.unsplash.com/photo-1655720828018-edd2daec9349?w=800',
    'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800',
  ],
  'programming': [
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
    'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800',
  ],
  'cybersecurity': [
    'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800',
    'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=800',
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800',
  ],
  'tech': [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
    'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=800',
    'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800',
  ],
  'cuevents': [
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
    'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800',
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
  ],
  'innovation': [
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800',
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800',
    'https://images.unsplash.com/photo-1573164713988-8665fc963095?w=800',
  ],
};

// Post content templates (expanded for more variety)
const POST_TEMPLATES = [
  "Just attended an amazing workshop on ethical hacking! 🔐 Learning new penetration testing techniques.",
  "Working on a new AI project for my semester. Anyone interested in machine learning collaboration?",
  "Chandigarh University is hosting a coding competition next week. Who's participating? 💻",
  "New club opening alert! Join us to explore the world of cybersecurity.",
  "Just finished an awesome programming marathon. Built a cool web app in 24 hours! 🚀",
  "Information Security seminar happening this Friday. Don't miss it!",
  "Looking for team members for the upcoming hackathon at CU. DM me if interested!",
  "Great session on blockchain technology today. The future is decentralized! ⛓️",
  "Anyone else excited about the new research lab opening in the CSE department?",
  "Pro tip: Always sanitize your inputs! Security first 🛡️",
  "Just deployed my first full-stack application. Feeling accomplished! 🎉",
  "CU Tech Fest is around the corner. Get ready for some amazing competitions!",
  "Learning about neural networks and deep learning. The AI field is fascinating!",
  "Cybersecurity awareness week at CU. Stay safe online, everyone!",
  "Join our coding community for daily challenges and discussions! 👨‍💻",
  "Finally cracked that algorithm problem I've been working on for days! 🎯",
  "Check out this cool Python library I discovered. Game changer for data analysis!",
  "Just got my first pull request merged into an open-source project! 🌟",
  "Who's up for a late-night coding session at the library? ☕",
  "Attending a guest lecture by a Google engineer tomorrow. So excited!",
  "My mobile app just crossed 1000 downloads! Thanks everyone! 📱",
  "Debugging is like being a detective in a crime movie where you're also the murderer 😅",
  "Started learning Rust today. This language is mind-blowing!",
  "Anyone want to collaborate on a machine learning project?",
  "Just finished reading 'Clean Code'. Refactoring all my projects now! 📚",
  "Hot take: Tabs vs Spaces debate is overrated. Just use a formatter!",
  "Excited to present my research paper at the tech symposium!",
  "Building a chatbot using GPT API. The possibilities are endless!",
  "Remember: The best code is no code at all. Think before you code!",
  "Weekend project: Creating a portfolio website from scratch 💼",
  "Docker has changed my development workflow completely! 🐳",
  "Getting started with cloud computing on AWS. Any tips?",
  "Code review session today. Always learning from teammates! 🤝",
  "Just discovered this amazing VS Code extension. Productivity++",
  "Working on my DSA skills. LeetCode grind never stops! 💪",
  "Quantum computing lecture today blew my mind! 🧠",
  "Anyone interested in starting a study group for competitive programming?",
  "My GitHub streak is at 100 days! Consistency is key 🔥",
  "Built a REST API in Node.js. Backend development is so satisfying!",
  "CSS can be frustrating, but when it works... *chef's kiss* 👨‍🍳",
  "Exploring Web3 and blockchain development. The future of internet!",
  "Just solved a bug that's been haunting me for 3 days. Best feeling ever!",
  "Participating in Google Code Jam this year. Wish me luck! 🍀",
  "IoT project showcase happening next week. Come check it out!",
  "Started contributing to open source. Best decision ever!",
  "Learning system design patterns. Architecture is art! 🏗️",
  "Game development with Unity is more fun than I expected! 🎮",
  "Database optimization reduced query time by 80%! Performance matters!",
  "Agile methodology makes so much sense now after working in a team.",
  "Anyone else think documentation is underrated? Write docs, people!",
];



// Helper function to get random items from array
const getRandomItems = (array, count) => {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, Math.min(count, array.length));
};

// Helper function to get random item from array
const getRandomItem = (array) => {
  return array[Math.floor(Math.random() * array.length)];
};

// Generate random users
const seedUsers = async () => {
  console.log('\n📝 Creating users...');
  const users = [];
  
  for (let i = 0; i < NUM_USERS; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const username = faker.internet.username({ firstName, lastName }).toLowerCase();
    
    // Hash password
    const password = 'Password123!'; // Default password for all seeded users
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    const user = new User({
      username: username,
      name: `${firstName} ${lastName}`,
      email: faker.internet.email({ firstName, lastName }).toLowerCase(),
      passwordHash: passwordHash,
      bio: faker.lorem.sentence(),
      department: getRandomItem(DEPARTMENTS),
      interests: getRandomItems(INTERESTS, faker.number.int({ min: 2, max: 5 })),
      role: 'user',
      avatarUrl: '', // No avatar for seeded users
    });
    
    try {
      const savedUser = await user.save();
      users.push(savedUser);
      console.log(`   ✓ Created user: ${savedUser.username} (${savedUser.email})`);
    } catch (error) {
      console.error(`   ✗ Failed to create user ${username}:`, error.message);
    }
  }
  
  console.log(`\n✅ Successfully created ${users.length}/${NUM_USERS} users`);
  return users;
};

// Generate random posts
const seedPosts = async (users) => {
  console.log('\n📝 Creating posts...');
  const posts = [];
  
  for (let i = 0; i < NUM_POSTS; i++) {
    const author = getRandomItem(users);
    const contentText = getRandomItem(POST_TEMPLATES);
    const numHashtags = faker.number.int({ min: 2, max: 4 });
    const selectedHashtags = getRandomItems(HASHTAGS, numHashtags);
    
    // Select image based on first hashtag (ALL posts get images)
    const firstHashtag = selectedHashtags[0].replace('#', '').toLowerCase();
    const imagesForHashtag = HASHTAG_IMAGES[firstHashtag];
    const imageUrl = imagesForHashtag ? getRandomItem(imagesForHashtag) : 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800';
    
    const post = new Post({
      author: author._id,
      contentText: `${contentText}\n\n${selectedHashtags.join(' ')}`,
      imageUrl: imageUrl,
      hashtags: selectedHashtags.map(tag => tag.replace('#', '')),
      mentions: [], // No mentions for seeded posts
      // No fake counts - they will be calculated from actual likes/comments
    });
    
    try {
      const savedPost = await post.save();
      posts.push(savedPost);
      const imageIndicator = imageUrl ? '🖼️' : '';
      console.log(`   ✓ Created post by ${author.username}: "${contentText.substring(0, 50)}..." ${imageIndicator}`);
    } catch (error) {
      console.error(`   ✗ Failed to create post:`, error.message);
    }
  }
  
  console.log(`\n✅ Successfully created ${posts.length}/${NUM_POSTS} posts`);
  return posts;
};

// Generate likes for posts
const seedLikes = async (users, posts) => {
  console.log('\n📝 Creating likes...');
  const likes = [];
  
  for (const post of posts) {
    // Each post gets 0-8 random likes
    const numLikes = faker.number.int({ min: 0, max: 8 });
    const likers = getRandomItems(users, numLikes);
    
    for (const user of likers) {
      try {
        const like = new Like({
          post: post._id,
          user: user._id,
        });
        
        await like.save();
        likes.push(like);
        
        // Update post's likesCount
        await Post.findByIdAndUpdate(post._id, {
          $inc: { likesCount: 1 }
        });
      } catch (error) {
        // Ignore duplicate like errors (user already liked this post)
        if (error.code !== 11000) {
          console.error(`   ✗ Failed to create like:`, error.message);
        }
      }
    }
  }
  
  console.log(`\n✅ Successfully created ${likes.length} likes across ${posts.length} posts`);
  return likes;
};

// Generate comments for posts
const seedComments = async (users, posts) => {
  console.log('\n📝 Creating comments...');
  const comments = [];
  
  const COMMENT_TEMPLATES = [
    "Great post! Really insightful.",
    "Thanks for sharing this!",
    "I totally agree with this.",
    "This is so helpful, thanks!",
    "Interesting perspective!",
    "Love this! 🔥",
    "Count me in!",
    "Where can I sign up?",
    "This is exactly what I needed.",
    "Can't wait for this!",
  ];
  
  for (const post of posts) {
    // Each post gets 0-5 random comments
    const numComments = faker.number.int({ min: 0, max: 5 });
    
    for (let i = 0; i < numComments; i++) {
      const commenter = getRandomItem(users);
      const commentText = getRandomItem(COMMENT_TEMPLATES);
      
      try {
        const comment = new Comment({
          post: post._id,
          author: commenter._id,
          contentText: commentText,
        });
        
        await comment.save();
        comments.push(comment);
        
        // Update post's commentsCount
        await Post.findByIdAndUpdate(post._id, {
          $inc: { commentsCount: 1 }
        });
      } catch (error) {
        console.error(`   ✗ Failed to create comment:`, error.message);
      }
    }
  }
  
  console.log(`\n✅ Successfully created ${comments.length} comments across ${posts.length} posts`);
  return comments;
};

// Generate clubs
const seedClubs = async (users) => {
  console.log('\n📝 Creating clubs...');
  const clubs = [];
  
  const clubsData = [
    {
      name: `AI Innovators ${faker.number.int({ min: 1, max: 999 })}`,
      description: 'A community for machine learning and artificial intelligence enthusiasts. Join us to explore the cutting-edge world of AI, neural networks, and data science!',
      category: 'technology',
    },
    {
      name: `Cyber Shield ${faker.number.int({ min: 1, max: 999 })}`,
      description: 'Dedicated to cybersecurity geeks and ethical hackers. Learn about penetration testing, network security, cryptography, and how to protect digital assets.',
      category: 'technology',
    },
  ];
  
  for (const clubData of clubsData) {
    // Select random creator from users
    const creator = getRandomItem(users);
    
    // Select random members (3-7 members)
    const numMembers = faker.number.int({ min: 3, max: 7 });
    const members = getRandomItems(users, numMembers).map(user => ({
      user: user._id,
      role: user._id.equals(creator._id) ? 'admin' : 'member',
      joinedAt: faker.date.recent({ days: 30 }),
    }));
    
    // Ensure creator is in members list as admin
    if (!members.find(m => m.user.equals(creator._id))) {
      members.push({
        user: creator._id,
        role: 'admin',
        joinedAt: faker.date.recent({ days: 30 }),
      });
    }
    
    const club = new Club({
      name: clubData.name,
      description: clubData.description,
      category: clubData.category,
      members: members,
      avatarUrl: '',
    });
    
    try {
      const savedClub = await club.save();
      clubs.push(savedClub);
      console.log(`   ✓ Created club: ${savedClub.name} (${members.length} members)`);
    } catch (error) {
      console.error(`   ✗ Failed to create club ${clubData.name}:`, error.message);
    }
  }
  
  console.log(`\n✅ Successfully created ${clubs.length}/${NUM_CLUBS} clubs`);
  return clubs;
};

// Main seeder function
const seed = async () => {
  try {
    console.log('🌱 Starting CuBuzz Data Seeder...\n');
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📍 Database: ${process.env.MONGODB_URI || 'mongodb://localhost:27017/cubuzz'}\n`);
    
    // Connect to database
    await connectDB();
    console.log('✅ MongoDB Connected\n');
    
    // Check if --clear flag is provided
    const shouldClear = process.argv.includes('--clear');
    
    if (shouldClear) {
      console.log('⚠️  CLEARING DATABASE...');
      await clearDatabase();
      console.log('🗑️  Database cleared successfully!\n');
    } else {
      console.log('⚠️  Options:');
      console.log('   - This will create 30 users, 100 posts, and 2 clubs');
      console.log('   - All posts will have images');
      console.log('   - Existing data will NOT be deleted');
      console.log('   - Use "npm run seed:clear" to clear database first\n');
    }
    
    // Seed data
    const users = await seedUsers();
    const posts = await seedPosts(users);
    const likes = await seedLikes(users, posts);
    const comments = await seedComments(users, posts);
    const clubs = await seedClubs(users);
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 SEEDING SUMMARY');
    console.log('='.repeat(60));
    console.log(`👥 Total Users Created:    ${users.length}`);
    console.log(`📝 Total Posts Created:    ${posts.length}`);
    console.log(`❤️  Total Likes Created:    ${likes.length}`);
    console.log(`💬 Total Comments Created: ${comments.length}`);
    console.log(`🎯 Total Clubs Created:    ${clubs.length}`);
    console.log('='.repeat(60));
    console.log('\n✅ Database seeding completed successfully!');
    console.log('💡 Default password for all seeded users: Password123!\n');
    
    // Disconnect from database
    await disconnectDB();
    console.log('🔌 Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Seeding failed:', error);
    await disconnectDB();
    process.exit(1);
  }
};

// Run seeder
seed();
