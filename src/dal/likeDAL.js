const Like = require('../models/Like');
const { incrementLikesCount, decrementLikesCount } = require('./postDAL');

/**
 * Create a like (user likes a post)
 */
async function createLike({ postId, userId }) {
  // Check if like already exists
  const existingLike = await Like.findOne({ post: postId, user: userId });
  
  if (existingLike) {
    throw new Error('User has already liked this post');
  }
  
  const like = new Like({
    post: postId,
    user: userId
  });
  
  const savedLike = await like.save();
  
  // Increment the post's likes count
  await incrementLikesCount(postId);
  
  return savedLike;
}

/**
 * Delete a like (user unlikes a post)
 */
async function deleteLike({ postId, userId }) {
  const like = await Like.findOneAndDelete({ post: postId, user: userId });
  
  if (!like) {
    throw new Error('Like not found');
  }
  
  // Decrement the post's likes count
  await decrementLikesCount(postId);
  
  return like;
}

/**
 * Check if user has liked a post
 */
async function hasUserLikedPost(postId, userId) {
  const like = await Like.findOne({ post: postId, user: userId });
  return !!like;
}

/**
 * Get likes for a post
 */
async function getLikesByPost(postId, limit = 100, skip = 0) {
  return await Like.find({ post: postId })
    .populate('user', 'username email avatarUrl')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get posts liked by a user
 */
async function getLikesByUser(userId, limit = 50, skip = 0) {
  return await Like.find({ user: userId })
    .populate('post')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get like count for a post
 */
async function getLikeCount(postId) {
  return await Like.countDocuments({ post: postId });
}

/**
 * Toggle like (like if not liked, unlike if already liked)
 */
async function toggleLike({ postId, userId }) {
  const existingLike = await Like.findOne({ post: postId, user: userId });
  
  if (existingLike) {
    // Unlike
    await deleteLike({ postId, userId });
    return { liked: false, message: 'Post unliked' };
  } else {
    // Like
    await createLike({ postId, userId });
    return { liked: true, message: 'Post liked' };
  }
}

module.exports = {
  createLike,
  deleteLike,
  hasUserLikedPost,
  getLikesByPost,
  getLikesByUser,
  getLikeCount,
  toggleLike
};
