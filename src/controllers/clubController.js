const clubDAL = require('../dal/clubDAL');
const logger = require('../utils/logger');
const { NotFoundError, AuthorizationError } = require('../utils/errors');

/**
 * Get all clubs
 */
async function getAllClubs(req, res) {
  try {
    const { limit = 50, skip = 0, category } = req.query;

    let clubs;
    if (category) {
      clubs = await clubDAL.getClubsByCategory(category, parseInt(limit), parseInt(skip));
    } else {
      clubs = await clubDAL.getAllClubs(parseInt(limit), parseInt(skip));
    }

    return res.json({ clubs, count: clubs.length });
  } catch (error) {
    console.error('Get clubs error:', error);
    return res.status(500).json({ message: 'Failed to get clubs', error: error.message });
  }
}

/**
 * Get single club by ID
 */
async function getClub(req, res) {
  try {
    const { id } = req.params;

    const club = await clubDAL.getClubById(id, true);
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }

    return res.json(club);
  } catch (error) {
    console.error('Get club error:', error);
    return res.status(500).json({ message: 'Failed to get club', error: error.message });
  }
}

/**
 * Create new club
 */
async function createClub(req, res) {
  const { name, description, category } = req.body;
  const userId = req.user.id;

  logger.request('Create club request', {
    userId,
    clubName: name,
    category
  });

  // Normalize category to lowercase
  const normalizedCategory = category.toLowerCase();

  logger.database('Creating club', { name, category: normalizedCategory });

  const club = await clubDAL.createClub({
    name: name.trim(),
    description: description.trim(),
    category: normalizedCategory,
    creatorId: userId
  });

  const populatedClub = await clubDAL.getClubById(club._id, true);

  logger.success('Club created successfully', {
    clubId: populatedClub._id,
    name: populatedClub.name,
    category: populatedClub.category
  });

  return res.status(201).json({
    success: true,
    message: 'Club created successfully',
    data: populatedClub
  });
}

/**
 * Join a club
 */
async function joinClub(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const club = await clubDAL.getClubById(id);
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }

    const updatedClub = await clubDAL.addMemberToClub(id, userId, 'member');

    return res.json({ message: 'Successfully joined club', club: updatedClub });
  } catch (error) {
    if (error.message === 'User is already a member') {
      return res.status(409).json({ message: error.message });
    }
    console.error('Join club error:', error);
    return res.status(500).json({ message: 'Failed to join club', error: error.message });
  }
}

/**
 * Leave a club
 */
async function leaveClub(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const club = await clubDAL.getClubById(id);
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }

    const updatedClub = await clubDAL.removeMemberFromClub(id, userId);

    return res.json({ message: 'Successfully left club', club: updatedClub });
  } catch (error) {
    console.error('Leave club error:', error);
    return res.status(500).json({ message: 'Failed to leave club', error: error.message });
  }
}

/**
 * Get club events
 */
async function getClubEvents(req, res) {
  try {
    const { id } = req.params;

    console.log('🔍 Fetching events for club:', id);
    const club = await clubDAL.getClubById(id);
    
    if (!club) {
      console.log('❌ Club not found:', id);
      return res.status(404).json({ message: 'Club not found' });
    }

    // Return events sorted by date (upcoming first)
    const events = club.events
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .filter(event => new Date(event.date) >= new Date() || true); // Include all events for now

    console.log(`✅ Found ${events.length} events for club ${id}`);
    return res.json(events);
  } catch (error) {
    console.error('Get club events error:', error);
    return res.status(500).json({ message: 'Failed to get events', error: error.message });
  }
}

/**
 * Create event for club
 */
async function createEvent(req, res) {
  try {
    console.log('📥 Create event request:', {
      clubId: req.params.id,
      body: req.body,
      userId: req.user.id
    });

    const { id } = req.params;
    const { title, description, date, location } = req.body;
    const userId = req.user.id;

    // Validation
    if (!title || !date) {
      console.log('❌ Validation failed: Missing required fields');
      return res.status(400).json({ 
        message: 'Title and date are required',
        received: { title: !!title, date: !!date }
      });
    }

    // Validate title length
    if (title.length > 200) {
      return res.status(400).json({ message: 'Event title cannot exceed 200 characters' });
    }

    // Validate date format
    const eventDate = new Date(date);
    if (isNaN(eventDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date format' });
    }

    // Check if date is in the past
    if (eventDate < new Date()) {
      return res.status(400).json({ message: 'Event date must be in the future' });
    }

    console.log('🔍 Fetching club:', id);
    const club = await clubDAL.getClubById(id);
    if (!club) {
      console.log('❌ Club not found:', id);
      return res.status(404).json({ message: 'Club not found' });
    }

    // Check if user is a member (optionally admin/moderator only)
    const isMember = club.members.some(m => {
      const memberId = typeof m.user === 'object' ? m.user._id.toString() : m.user.toString();
      return memberId === userId;
    });
    
    if (!isMember) {
      console.log('❌ User is not a member:', userId);
      return res.status(403).json({ message: 'You must be a member to create events' });
    }

    const event = {
      title: title.trim(),
      description: description?.trim() || '',
      date: eventDate,
      location: location?.trim() || ''
    };

    console.log('💾 Adding event to club:', event);
    const updatedClub = await clubDAL.addEventToClub(id, event);

    // Emit Socket.io event
    if (req.io) {
      req.io.emit('newEvent', { clubId: id, event });
      console.log('📡 Socket.io event emitted');
    }

    console.log('✅ Event created successfully:', {
      clubId: id,
      eventTitle: event.title,
      totalEvents: updatedClub.events.length
    });

    return res.status(201).json({ 
      message: 'Event created successfully', 
      club: updatedClub,
      event: updatedClub.events[updatedClub.events.length - 1] // Return the newly created event
    });
  } catch (error) {
    console.error('❌ Create event error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors
      });
    }
    
    // Handle cast errors (invalid ObjectId)
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid club ID format' });
    }

    return res.status(500).json({ message: 'Failed to create event', error: error.message });
  }
}

/**
 * Get user's clubs
 */
async function getMyClubs(req, res) {
  try {
    const userId = req.user.id;
    const { limit = 50, skip = 0 } = req.query;

    const clubs = await clubDAL.getClubsByMember(userId, parseInt(limit), parseInt(skip));

    return res.json({ clubs, count: clubs.length });
  } catch (error) {
    console.error('Get my clubs error:', error);
    return res.status(500).json({ message: 'Failed to get clubs', error: error.message });
  }
}

module.exports = {
  getAllClubs,
  getClub,
  createClub,
  joinClub,
  leaveClub,
  getClubEvents,
  createEvent,
  getMyClubs
};
