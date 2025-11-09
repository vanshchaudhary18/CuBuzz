const { setupTestDB, teardownTestDB, clearTestDB } = require('./testDbSetup');
const userDAL = require('../src/dal/userDAL');
const postDAL = require('../src/dal/postDAL');
const clubDAL = require('../src/dal/clubDAL');
const commentDAL = require('../src/dal/commentDAL');
const likeDAL = require('../src/dal/likeDAL');
const bcrypt = require('bcryptjs');

describe('Database Operations', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  describe('User Operations', () => {
    test('Insert sample user and verify', async () => {
      // Insert user
      const passwordHash = await bcrypt.hash('testpassword', 10);
      const user = await userDAL.createUser({
        username: 'john_doe',
        email: 'john@example.com',
        passwordHash,
        bio: 'Computer Science student',
        department: 'Computer Science',
        interests: ['AI', 'Web Development']
      });

      // Verify user was created
      expect(user).toBeDefined();
      expect(user._id).toBeDefined();
      expect(user.username).toBe('john_doe');
      expect(user.email).toBe('john@example.com');
      expect(user.department).toBe('Computer Science');
      expect(user.interests).toEqual(['AI', 'Web Development']);
      expect(user.passwordHash).toBeDefined();
      
      // Verify we can find the user
      const foundUser = await userDAL.findUserByEmail('john@example.com');
      expect(foundUser).toBeDefined();
      expect(foundUser.username).toBe('john_doe');
    });

    test('Query users by department', async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      
      // Create users in different departments
      await userDAL.createUser({
        username: 'cs_user1',
        email: 'cs1@example.com',
        passwordHash,
        department: 'Computer Science'
      });

      await userDAL.createUser({
        username: 'cs_user2',
        email: 'cs2@example.com',
        passwordHash,
        department: 'Computer Science'
      });

      await userDAL.createUser({
        username: 'eng_user',
        email: 'eng@example.com',
        passwordHash,
        department: 'Engineering'
      });

      // Query by department
      const csUsers = await userDAL.getUsersByDepartment('Computer Science');
      expect(csUsers).toHaveLength(2);
      expect(csUsers.every(u => u.department === 'Computer Science')).toBe(true);

      const engUsers = await userDAL.getUsersByDepartment('Engineering');
      expect(engUsers).toHaveLength(1);
      expect(engUsers[0].department).toBe('Engineering');
    });

    test('Query users by interest', async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      
      // Create users with different interests
      await userDAL.createUser({
        username: 'ai_fan1',
        email: 'ai1@example.com',
        passwordHash,
        interests: ['AI', 'Machine Learning']
      });

      await userDAL.createUser({
        username: 'ai_fan2',
        email: 'ai2@example.com',
        passwordHash,
        interests: ['AI', 'Web Development']
      });

      await userDAL.createUser({
        username: 'web_dev',
        email: 'web@example.com',
        passwordHash,
        interests: ['Web Development']
      });

      // Query by interest
      const aiUsers = await userDAL.getUsersByInterest('AI');
      expect(aiUsers).toHaveLength(2);
      expect(aiUsers.every(u => u.interests.includes('AI'))).toBe(true);

      const webUsers = await userDAL.getUsersByInterest('Web Development');
      expect(webUsers).toHaveLength(2);
    });

    test('Delete user', async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      const user = await userDAL.createUser({
        username: 'temp_user',
        email: 'temp@example.com',
        passwordHash
      });

      expect(user).toBeDefined();

      // Delete user
      await userDAL.deleteUser(user._id);

      // Verify user was deleted
      const foundUser = await userDAL.findUserById(user._id);
      expect(foundUser).toBeNull();
    });
  });

  describe('Post Operations', () => {
    let testUser;

    beforeEach(async () => {
      // Create a test user for post operations
      const passwordHash = await bcrypt.hash('testpassword', 10);
      testUser = await userDAL.createUser({
        username: 'post_author',
        email: 'author@example.com',
        passwordHash,
        department: 'Computer Science',
        interests: ['AI', 'Web Development']
      });
    });

    test('Insert sample post and verify', async () => {
      // Insert post
      const post = await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'My first post about AI! #AI #MachineLearning',
        hashtags: ['ai', 'machinelearning'],
        mentions: []
      });

      // Verify post was created
      expect(post).toBeDefined();
      expect(post._id).toBeDefined();
      expect(post.author.toString()).toBe(testUser._id.toString());
      expect(post.contentText).toContain('My first post');
      expect(post.hashtags).toEqual(['ai', 'machinelearning']);
      expect(post.likesCount).toBe(0);
      expect(post.commentsCount).toBe(0);

      // Verify we can find the post
      const foundPost = await postDAL.getPostById(post._id);
      expect(foundPost).toBeDefined();
      expect(foundPost.contentText).toBe(post.contentText);
    });

    test('Query posts by author', async () => {
      // Create multiple posts
      await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Post 1',
        hashtags: []
      });

      await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Post 2',
        hashtags: []
      });

      // Query posts by author
      const userPosts = await postDAL.getPostsByAuthor(testUser._id);
      expect(userPosts).toHaveLength(2);
      expect(userPosts.every(p => p.author._id.toString() === testUser._id.toString())).toBe(true);
    });

    test('Query posts by department', async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      
      // Create users in same department
      const csUser1 = await userDAL.createUser({
        username: 'cs1',
        email: 'cs1@example.com',
        passwordHash,
        department: 'Computer Science'
      });

      const csUser2 = await userDAL.createUser({
        username: 'cs2',
        email: 'cs2@example.com',
        passwordHash,
        department: 'Computer Science'
      });

      // Create user in different department
      const engUser = await userDAL.createUser({
        username: 'eng1',
        email: 'eng1@example.com',
        passwordHash,
        department: 'Engineering'
      });

      // Create posts
      await postDAL.createPost({
        authorId: csUser1._id,
        contentText: 'CS post 1',
        hashtags: []
      });

      await postDAL.createPost({
        authorId: csUser2._id,
        contentText: 'CS post 2',
        hashtags: []
      });

      await postDAL.createPost({
        authorId: engUser._id,
        contentText: 'Eng post 1',
        hashtags: []
      });

      // Query posts by department
      const csPosts = await postDAL.getPostsByDepartment('Computer Science');
      expect(csPosts).toHaveLength(2);
      expect(csPosts.every(p => p.author.department === 'Computer Science')).toBe(true);

      const engPosts = await postDAL.getPostsByDepartment('Engineering');
      expect(engPosts).toHaveLength(1);
      expect(engPosts[0].author.department).toBe('Engineering');
    });

    test('Query posts by interest', async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      
      // Create users with AI interest
      const aiUser1 = await userDAL.createUser({
        username: 'ai1',
        email: 'ai1@example.com',
        passwordHash,
        interests: ['AI']
      });

      const aiUser2 = await userDAL.createUser({
        username: 'ai2',
        email: 'ai2@example.com',
        passwordHash,
        interests: ['AI', 'Robotics']
      });

      // Create user without AI interest
      const otherUser = await userDAL.createUser({
        username: 'other',
        email: 'other@example.com',
        passwordHash,
        interests: ['Sports']
      });

      // Create posts
      await postDAL.createPost({
        authorId: aiUser1._id,
        contentText: 'AI post 1',
        hashtags: []
      });

      await postDAL.createPost({
        authorId: aiUser2._id,
        contentText: 'AI post 2',
        hashtags: []
      });

      await postDAL.createPost({
        authorId: otherUser._id,
        contentText: 'Other post',
        hashtags: []
      });

      // Query posts by interest
      const aiPosts = await postDAL.getPostsByInterest('AI');
      expect(aiPosts).toHaveLength(2);
      // Verify posts are from users with AI interest
      const authorIds = aiPosts.map(p => p.author._id.toString());
      expect(authorIds).toContain(aiUser1._id.toString());
      expect(authorIds).toContain(aiUser2._id.toString());
    });

    test('Query posts by hashtag', async () => {
      // Create posts with hashtags
      await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Post about AI',
        hashtags: ['ai', 'tech']
      });

      await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Another AI post',
        hashtags: ['ai', 'ml']
      });

      await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Sports post',
        hashtags: ['sports']
      });

      // Query by hashtag
      const aiPosts = await postDAL.getPostsByHashtag('ai');
      expect(aiPosts).toHaveLength(2);
      expect(aiPosts.every(p => p.hashtags.includes('ai'))).toBe(true);

      const sportsPosts = await postDAL.getPostsByHashtag('sports');
      expect(sportsPosts).toHaveLength(1);
    });

    test('Delete post', async () => {
      const post = await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Temporary post',
        hashtags: []
      });

      expect(post).toBeDefined();

      // Delete post
      await postDAL.deletePost(post._id);

      // Verify post was deleted
      const foundPost = await postDAL.getPostById(post._id);
      expect(foundPost).toBeNull();
    });
  });

  describe('Comment Operations', () => {
    let testUser;
    let testPost;

    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      testUser = await userDAL.createUser({
        username: 'commenter',
        email: 'commenter@example.com',
        passwordHash
      });

      testPost = await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Post for comments',
        hashtags: []
      });
    });

    test('Add comment to post and verify counter', async () => {
      // Initial state
      let post = await postDAL.getPostById(testPost._id);
      expect(post.commentsCount).toBe(0);

      // Add comment
      const comment = await commentDAL.createComment({
        postId: testPost._id,
        authorId: testUser._id,
        contentText: 'Great post!'
      });

      expect(comment).toBeDefined();
      expect(comment.contentText).toBe('Great post!');

      // Verify counter incremented
      post = await postDAL.getPostById(testPost._id);
      expect(post.commentsCount).toBe(1);

      // Get comments
      const comments = await commentDAL.getCommentsByPost(testPost._id);
      expect(comments).toHaveLength(1);
      expect(comments[0].contentText).toBe('Great post!');
    });

    test('Delete comment and verify counter', async () => {
      // Add comment
      const comment = await commentDAL.createComment({
        postId: testPost._id,
        authorId: testUser._id,
        contentText: 'Temporary comment'
      });

      let post = await postDAL.getPostById(testPost._id);
      expect(post.commentsCount).toBe(1);

      // Delete comment
      await commentDAL.deleteComment(comment._id);

      // Verify counter decremented
      post = await postDAL.getPostById(testPost._id);
      expect(post.commentsCount).toBe(0);

      // Verify comment was deleted
      const comments = await commentDAL.getCommentsByPost(testPost._id);
      expect(comments).toHaveLength(0);
    });
  });

  describe('Like Operations', () => {
    let testUser;
    let testPost;

    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      testUser = await userDAL.createUser({
        username: 'liker',
        email: 'liker@example.com',
        passwordHash
      });

      testPost = await postDAL.createPost({
        authorId: testUser._id,
        contentText: 'Post for likes',
        hashtags: []
      });
    });

    test('Like post and verify counter', async () => {
      // Initial state
      let post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(0);

      // Like post
      const like = await likeDAL.createLike({
        postId: testPost._id,
        userId: testUser._id
      });

      expect(like).toBeDefined();

      // Verify counter incremented
      post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(1);

      // Check if user liked
      const hasLiked = await likeDAL.hasUserLikedPost(testPost._id, testUser._id);
      expect(hasLiked).toBe(true);
    });

    test('Unlike post and verify counter', async () => {
      // Like post
      await likeDAL.createLike({
        postId: testPost._id,
        userId: testUser._id
      });

      let post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(1);

      // Unlike post
      await likeDAL.deleteLike({
        postId: testPost._id,
        userId: testUser._id
      });

      // Verify counter decremented
      post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(0);

      // Check if user liked
      const hasLiked = await likeDAL.hasUserLikedPost(testPost._id, testUser._id);
      expect(hasLiked).toBe(false);
    });

    test('Prevent duplicate likes', async () => {
      // Like post
      await likeDAL.createLike({
        postId: testPost._id,
        userId: testUser._id
      });

      // Try to like again (should throw error)
      await expect(
        likeDAL.createLike({
          postId: testPost._id,
          userId: testUser._id
        })
      ).rejects.toThrow();

      // Verify count is still 1
      const post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(1);
    });

    test('Toggle like functionality', async () => {
      let post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(0);

      // First toggle - like
      let result = await likeDAL.toggleLike({
        postId: testPost._id,
        userId: testUser._id
      });
      expect(result.liked).toBe(true);

      post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(1);

      // Second toggle - unlike
      result = await likeDAL.toggleLike({
        postId: testPost._id,
        userId: testUser._id
      });
      expect(result.liked).toBe(false);

      post = await postDAL.getPostById(testPost._id);
      expect(post.likesCount).toBe(0);
    });
  });

  describe('Club Operations', () => {
    let testUser;

    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('testpassword', 10);
      testUser = await userDAL.createUser({
        username: 'club_member',
        email: 'member@example.com',
        passwordHash
      });
    });

    test('Create club and verify', async () => {
      const club = await clubDAL.createClub({
        name: 'AI Research Club',
        description: 'For AI enthusiasts',
        category: 'technology',
        creatorId: testUser._id
      });

      expect(club).toBeDefined();
      expect(club.name).toBe('AI Research Club');
      expect(club.category).toBe('technology');
      expect(club.members).toHaveLength(1);
      expect(club.members[0].user.toString()).toBe(testUser._id.toString());
      expect(club.members[0].role).toBe('admin');
    });

    test('Add member to club', async () => {
      const club = await clubDAL.createClub({
        name: 'Test Club',
        description: 'Test',
        category: 'other',
        creatorId: testUser._id
      });

      const passwordHash = await bcrypt.hash('testpassword', 10);
      const newMember = await userDAL.createUser({
        username: 'new_member',
        email: 'newmember@example.com',
        passwordHash
      });

      // Add member
      const updatedClub = await clubDAL.addMemberToClub(club._id, newMember._id, 'member');
      expect(updatedClub.members).toHaveLength(2);
      
      const memberEntry = updatedClub.members.find(
        m => m.user.toString() === newMember._id.toString()
      );
      expect(memberEntry).toBeDefined();
      expect(memberEntry.role).toBe('member');
    });

    test('Add event to club', async () => {
      const club = await clubDAL.createClub({
        name: 'Event Club',
        description: 'Test',
        category: 'other',
        creatorId: testUser._id
      });

      const event = {
        title: 'Workshop',
        description: 'AI Workshop',
        date: new Date('2025-12-01'),
        location: 'Room 301'
      };

      const updatedClub = await clubDAL.addEventToClub(club._id, event);
      expect(updatedClub.events).toHaveLength(1);
      expect(updatedClub.events[0].title).toBe('Workshop');
      expect(updatedClub.events[0].location).toBe('Room 301');
    });

    test('Delete club', async () => {
      const club = await clubDAL.createClub({
        name: 'Temp Club',
        description: 'Temporary',
        category: 'other',
        creatorId: testUser._id
      });

      expect(club).toBeDefined();

      // Delete club
      await clubDAL.deleteClub(club._id);

      // Verify club was deleted
      const foundClub = await clubDAL.getClubById(club._id);
      expect(foundClub).toBeNull();
    });
  });

  describe('Complete Integration Test', () => {
    test('Full workflow: user -> post -> comment -> like -> delete', async () => {
      // Step 1: Create users
      const passwordHash = await bcrypt.hash('testpassword', 10);
      const author = await userDAL.createUser({
        username: 'author',
        email: 'author@example.com',
        passwordHash,
        department: 'Computer Science',
        interests: ['AI']
      });

      const commenter = await userDAL.createUser({
        username: 'commenter',
        email: 'commenter@example.com',
        passwordHash,
        department: 'Computer Science',
        interests: ['Web Development']
      });

      expect(author).toBeDefined();
      expect(commenter).toBeDefined();

      // Step 2: Create post
      const post = await postDAL.createPost({
        authorId: author._id,
        contentText: 'Check out my new AI project! #AI #MachineLearning',
        hashtags: ['ai', 'machinelearning']
      });

      expect(post).toBeDefined();
      expect(post.likesCount).toBe(0);
      expect(post.commentsCount).toBe(0);

      // Step 3: Add comment
      const comment = await commentDAL.createComment({
        postId: post._id,
        authorId: commenter._id,
        contentText: 'Looks amazing!'
      });

      expect(comment).toBeDefined();

      let updatedPost = await postDAL.getPostById(post._id);
      expect(updatedPost.commentsCount).toBe(1);

      // Step 4: Like post
      await likeDAL.createLike({
        postId: post._id,
        userId: commenter._id
      });

      updatedPost = await postDAL.getPostById(post._id);
      expect(updatedPost.likesCount).toBe(1);

      // Step 5: Query posts by department
      const deptPosts = await postDAL.getPostsByDepartment('Computer Science');
      expect(deptPosts.length).toBeGreaterThanOrEqual(1);
      expect(deptPosts.some(p => p._id.toString() === post._id.toString())).toBe(true);

      // Step 6: Query posts by interest
      const aiPosts = await postDAL.getPostsByInterest('AI');
      expect(aiPosts.length).toBeGreaterThanOrEqual(1);
      expect(aiPosts.some(p => p._id.toString() === post._id.toString())).toBe(true);

      // Step 7: Query posts by hashtag
      const hashtagPosts = await postDAL.getPostsByHashtag('ai');
      expect(hashtagPosts.length).toBeGreaterThanOrEqual(1);
      expect(hashtagPosts.some(p => p._id.toString() === post._id.toString())).toBe(true);

      // Step 8: Delete comment
      await commentDAL.deleteComment(comment._id);
      updatedPost = await postDAL.getPostById(post._id);
      expect(updatedPost.commentsCount).toBe(0);

      // Step 9: Delete like
      await likeDAL.deleteLike({
        postId: post._id,
        userId: commenter._id
      });
      updatedPost = await postDAL.getPostById(post._id);
      expect(updatedPost.likesCount).toBe(0);

      // Step 10: Delete post
      await postDAL.deletePost(post._id);
      const deletedPost = await postDAL.getPostById(post._id);
      expect(deletedPost).toBeNull();

      // Step 11: Delete users
      await userDAL.deleteUser(author._id);
      await userDAL.deleteUser(commenter._id);

      const deletedAuthor = await userDAL.findUserById(author._id);
      const deletedCommenter = await userDAL.findUserById(commenter._id);
      expect(deletedAuthor).toBeNull();
      expect(deletedCommenter).toBeNull();
    });
  });
});
