const Comment = require('../models/Comment');
const { incrementCommentsCount, decrementCommentsCount } = require('./postDAL');

/**
 * Create a new comment
 */
async function createComment({ postId, authorId, contentText }) {
  const comment = new Comment({
    post: postId,
    author: authorId,
    contentText
  });
  
  const savedComment = await comment.save();
  
  // Increment the post's comments count
  await incrementCommentsCount(postId);
  
  return savedComment;
}

/**
 * Get comment by ID
 */
async function getCommentById(commentId) {
  return await Comment.findById(commentId)
    .populate('author', 'username email avatarUrl');
}

/**
 * Get comments for a post
 */
async function getCommentsByPost(postId, limit = 50, skip = 0) {
  return await Comment.find({ post: postId })
    .populate('author', 'username email avatarUrl')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get comments by author
 */
async function getCommentsByAuthor(authorId, limit = 50, skip = 0) {
  return await Comment.find({ author: authorId })
    .populate('post')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Update comment
 */
async function updateComment(commentId, contentText) {
  return await Comment.findByIdAndUpdate(
    commentId,
    { contentText, updatedAt: Date.now() },
    { new: true, runValidators: true }
  ).populate('author', 'username email avatarUrl');
}

/**
 * Delete comment
 */
async function deleteComment(commentId) {
  const comment = await Comment.findById(commentId);
  
  if (!comment) {
    throw new Error('Comment not found');
  }
  
  const postId = comment.post;
  
  await Comment.findByIdAndDelete(commentId);
  
  // Decrement the post's comments count
  await decrementCommentsCount(postId);
  
  return comment;
}

/**
 * Get comment count for a post
 */
async function getCommentCount(postId) {
  return await Comment.countDocuments({ post: postId });
}

module.exports = {
  createComment,
  getCommentById,
  getCommentsByPost,
  getCommentsByAuthor,
  updateComment,
  deleteComment,
  getCommentCount
};
