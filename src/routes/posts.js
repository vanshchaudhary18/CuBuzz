const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const postController = require('../controllers/postController');

// All routes require authentication
router.use(verifyToken);

// Feed routes
router.get('/feed', postController.getFeed);
router.get('/feed/department', postController.getDepartmentFeed);
router.get('/feed/interests', postController.getInterestsFeed);

// Main feed (keep for backward compatibility)
router.get('/', postController.getFeed);

// CRUD operations
router.post('/', upload.single('image'), postController.createPost);
router.get('/:id', postController.getPost);
router.put('/:id', postController.updatePost);
router.delete('/:id', postController.deletePost);

// Comments
router.post('/:id/comments', postController.addComment);
router.get('/:id/comments', postController.getComments);

// Likes
router.post('/:id/like', postController.toggleLike);

module.exports = router;
