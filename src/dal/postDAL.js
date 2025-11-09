const Post = require('../models/Post');
const User = require('../models/User');

/**
 * Create a new post
 */
async function createPost({ authorId, contentText, imageUrl, hashtags, mentions }) {
  const post = new Post({
    author: authorId,
    contentText,
    imageUrl,
    hashtags: hashtags || [],
    mentions: mentions || []
  });
  
  return await post.save();
}

/**
 * Get post by ID with author details
 */
async function getPostById(postId, populateAuthor = true) {
  const query = Post.findById(postId);
  
  if (populateAuthor) {
    query.populate('author', 'username email avatarUrl department');
  }
  
  return await query;
}

/**
 * Get posts by author
 */
async function getPostsByAuthor(authorId, limit = 20, skip = 0) {
  return await Post.find({ author: authorId })
    .populate('author', 'username email avatarUrl department')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get posts by department (finds users in department, then their posts)
 */
async function getPostsByDepartment(department, limit = 50, skip = 0) {
  // First find users in the department
  const users = await User.find({ department }).select('_id');
  const userIds = users.map(u => u._id);
  
  return await Post.find({ author: { $in: userIds } })
    .populate('author', 'username email avatarUrl department')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get posts by interest (finds users with interest, then their posts)
 */
async function getPostsByInterest(interest, limit = 50, skip = 0) {
  // First find users with the interest
  const users = await User.find({ interests: interest }).select('_id');
  const userIds = users.map(u => u._id);
  
  return await Post.find({ author: { $in: userIds } })
    .populate('author', 'username email avatarUrl department')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get posts by hashtag
 */
async function getPostsByHashtag(hashtag, limit = 50, skip = 0) {
  return await Post.find({ hashtags: hashtag.toLowerCase() })
    .populate('author', 'username email avatarUrl department')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get recent posts (feed)
 */
async function getRecentPosts(limit = 50, skip = 0) {
  return await Post.find()
    .populate('author', 'username email avatarUrl department')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Update post content
 */
async function updatePost(postId, updates) {
  const { _id, author, createdAt, likesCount, commentsCount, ...safeUpdates } = updates;
  
  return await Post.findByIdAndUpdate(
    postId,
    { ...safeUpdates, updatedAt: Date.now() },
    { new: true, runValidators: true }
  ).populate('author', 'username email avatarUrl department');
}

/**
 * Delete post
 */
async function deletePost(postId) {
  return await Post.findByIdAndDelete(postId);
}

/**
 * Increment likes count
 */
async function incrementLikesCount(postId) {
  return await Post.findByIdAndUpdate(
    postId,
    { $inc: { likesCount: 1 } },
    { new: true }
  );
}

/**
 * Decrement likes count
 */
async function decrementLikesCount(postId) {
  return await Post.findByIdAndUpdate(
    postId,
    { $inc: { likesCount: -1 } },
    { new: true }
  );
}

/**
 * Increment comments count
 */
async function incrementCommentsCount(postId) {
  return await Post.findByIdAndUpdate(
    postId,
    { $inc: { commentsCount: 1 } },
    { new: true }
  );
}

/**
 * Decrement comments count
 */
async function decrementCommentsCount(postId) {
  return await Post.findByIdAndUpdate(
    postId,
    { $inc: { commentsCount: -1 } },
    { new: true }
  );
}

module.exports = {
  createPost,
  getPostById,
  getPostsByAuthor,
  getPostsByDepartment,
  getPostsByInterest,
  getPostsByHashtag,
  getRecentPosts,
  updatePost,
  deletePost,
  incrementLikesCount,
  decrementLikesCount,
  incrementCommentsCount,
  decrementCommentsCount
};
