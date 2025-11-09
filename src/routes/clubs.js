const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validate } = require('../middleware/validate');
const { createClubSchema, createEventSchema } = require('../validators/clubValidators');
const clubController = require('../controllers/clubController');

// All routes require authentication
router.use(verifyToken);

// Browse clubs
router.get('/', asyncHandler(clubController.getAllClubs));
router.get('/my', asyncHandler(clubController.getMyClubs));

// CRUD operations
router.post('/', validate(createClubSchema), asyncHandler(clubController.createClub));
router.get('/:id', asyncHandler(clubController.getClub));

// Membership
router.post('/:id/join', asyncHandler(clubController.joinClub));
router.post('/:id/leave', asyncHandler(clubController.leaveClub));

// Events
router.get('/:id/events', asyncHandler(clubController.getClubEvents));
router.post('/:id/events', validate(createEventSchema), asyncHandler(clubController.createEvent));

module.exports = router;
