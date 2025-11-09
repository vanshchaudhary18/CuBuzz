const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { checkAdmin } = require('../middleware/checkAdmin');
const adminController = require('../controllers/adminController');

// All admin routes require authentication and admin role
router.use(verifyToken);
router.use(checkAdmin);

// Dashboard stats
router.get('/stats', adminController.getDashboardStats);

// User management
router.get('/users', adminController.getAllUsers);
router.delete('/users/:id', adminController.deleteUser);

// Content moderation
router.get('/posts', adminController.getAllPosts);
router.delete('/posts/:id', adminController.deletePost);

// Club management
router.delete('/clubs/:id', adminController.deleteClub);

module.exports = router;
