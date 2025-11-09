const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const userController = require('../controllers/userController');

// All routes require authentication
router.use(verifyToken);

// Profile routes
router.get('/profile', userController.getCurrentProfile);
router.put('/profile', userController.updateProfile);
router.put('/avatar', upload.single('avatar'), userController.updateAvatar);

// Get user by ID (public profile)
router.get('/:id', userController.getUserById);

module.exports = router;
