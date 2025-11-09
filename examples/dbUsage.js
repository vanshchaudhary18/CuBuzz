/**
 * Example usage of CuBuzz database layer
 * 
 * This file demonstrates how to use the data access layer (DAL) functions
 * to interact with the MongoDB database.
 */

const { connectDB, disconnectDB } = require('../src/config/database');
const userDAL = require('../src/dal/userDAL');
const postDAL = require('../src/dal/postDAL');
const clubDAL = require('../src/dal/clubDAL');
const commentDAL = require('../src/dal/commentDAL');
const likeDAL = require('../src/dal/likeDAL');
const bcrypt = require('bcryptjs');

async function runExamples() {
  try {
    // Connect to database
    await connectDB();
    console.log('✓ Connected to database\n');

    // ========== USER OPERATIONS ==========
    console.log('========== USER OPERATIONS ==========');
    
    // Create users
    const passwordHash = await bcrypt.hash('password123', 10);
    const user1 = await userDAL.createUser({
      username: 'john_doe',
      name: 'John Doe',
      email: 'john@example.com',
      passwordHash,
      bio: 'Computer Science student interested in AI',
      department: 'Computer Science',
      interests: ['AI', 'Machine Learning', 'Web Development']
    });
    console.log('✓ Created user:', user1.username);

    const user2 = await userDAL.createUser({
      username: 'jane_smith',
      name: 'Jane Smith',
      email: 'jane@example.com',
      passwordHash,
      bio: 'Engineering student',
      department: 'Computer Science',
      interests: ['Web Development', 'Mobile Apps']
    });
    console.log('✓ Created user:', user2.username);

    // Find user by email
    const foundUser = await userDAL.findUserByEmail('john@example.com');
    console.log('✓ Found user by email:', foundUser.username);

    // Get users by department
    const csUsers = await userDAL.getUsersByDepartment('Computer Science');
    console.log(`✓ Found ${csUsers.length} users in Computer Science department\n`);

    // ========== POST OPERATIONS ==========
    console.log('========== POST OPERATIONS ==========');
    
    // Create posts
    const post1 = await postDAL.createPost({
      authorId: user1._id,
      contentText: 'Just finished my first ML project! #MachineLearning #AI',
      hashtags: ['machinelearning', 'ai'],
      mentions: [user2._id]
    });
    console.log('✓ Created post by', user1.username);

    const post2 = await postDAL.createPost({
      authorId: user2._id,
      contentText: 'New web dev tutorial series starting next week! #WebDevelopment',
      hashtags: ['webdevelopment']
    });
    console.log('✓ Created post by', user2.username);

    // Get posts by hashtag
    const mlPosts = await postDAL.getPostsByHashtag('machinelearning');
    console.log(`✓ Found ${mlPosts.length} posts with #machinelearning`);

    // Get posts by department
    const deptPosts = await postDAL.getPostsByDepartment('Computer Science');
    console.log(`✓ Found ${deptPosts.length} posts from Computer Science department\n`);

    // ========== COMMENT OPERATIONS ==========
    console.log('========== COMMENT OPERATIONS ==========');
    
    // Create comment
    const comment1 = await commentDAL.createComment({
      postId: post1._id,
      authorId: user2._id,
      contentText: 'Great work! Would love to see more details.'
    });
    console.log('✓ Created comment on post');

    // Get comments for post
    const comments = await commentDAL.getCommentsByPost(post1._id);
    console.log(`✓ Found ${comments.length} comments on post\n`);

    // ========== LIKE OPERATIONS ==========
    console.log('========== LIKE OPERATIONS ==========');
    
    // Like a post
    await likeDAL.createLike({
      postId: post1._id,
      userId: user2._id
    });
    console.log('✓ User liked post');

    // Check if user liked post
    const hasLiked = await likeDAL.hasUserLikedPost(post1._id, user2._id);
    console.log(`✓ User has liked post: ${hasLiked}`);

    // Get like count
    const likeCount = await likeDAL.getLikeCount(post1._id);
    console.log(`✓ Post has ${likeCount} likes\n`);

    // ========== CLUB OPERATIONS ==========
    console.log('========== CLUB OPERATIONS ==========');
    
    // Create club
    const club1 = await clubDAL.createClub({
      name: 'AI Research Club',
      description: 'For students interested in artificial intelligence and machine learning',
      category: 'technology',
      creatorId: user1._id
    });
    console.log('✓ Created club:', club1.name);

    // Add member to club
    await clubDAL.addMemberToClub(club1._id, user2._id, 'member');
    console.log('✓ Added member to club');

    // Add event to club
    await clubDAL.addEventToClub(club1._id, {
      title: 'AI Workshop',
      description: 'Introduction to neural networks',
      date: new Date('2025-11-15'),
      location: 'Room 301'
    });
    console.log('✓ Added event to club');

    // Get clubs by category
    const techClubs = await clubDAL.getClubsByCategory('technology');
    console.log(`✓ Found ${techClubs.length} technology clubs\n`);

    // ========== QUERY EXAMPLES ==========
    console.log('========== QUERY EXAMPLES ==========');
    
    // Get users by interest
    const aiUsers = await userDAL.getUsersByInterest('AI');
    console.log(`✓ Found ${aiUsers.length} users interested in AI`);

    // Get posts by interest
    const aiPosts = await postDAL.getPostsByInterest('AI');
    console.log(`✓ Found ${aiPosts.length} posts from users interested in AI`);

    // Get recent posts (feed)
    const recentPosts = await postDAL.getRecentPosts(10);
    console.log(`✓ Retrieved ${recentPosts.length} recent posts`);

    // Search users
    const searchResults = await userDAL.searchUsers('john');
    console.log(`✓ Found ${searchResults.length} users matching "john"\n`);

    console.log('========== ALL EXAMPLES COMPLETED ==========');

  } catch (error) {
    console.error('Error running examples:', error);
  } finally {
    await disconnectDB();
    console.log('\n✓ Disconnected from database');
  }
}

// Run examples if this file is executed directly
if (require.main === module) {
  runExamples();
}

module.exports = { runExamples };
