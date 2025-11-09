const Club = require('../models/Club');

/**
 * Create a new club
 */
async function createClub({ name, description, category, creatorId, avatarUrl }) {
  const club = new Club({
    name,
    description,
    category,
    avatarUrl,
    members: [{
      user: creatorId,
      role: 'admin',
      joinedAt: Date.now()
    }]
  });
  
  return await club.save();
}

/**
 * Get club by ID with member details
 */
async function getClubById(clubId, populateMembers = true) {
  const query = Club.findById(clubId);
  
  if (populateMembers) {
    query.populate('members.user', 'username email avatarUrl department');
  }
  
  return await query;
}

/**
 * Get all clubs
 */
async function getAllClubs(limit = 50, skip = 0) {
  return await Club.find()
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get clubs by category
 */
async function getClubsByCategory(category, limit = 50, skip = 0) {
  return await Club.find({ category })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Search clubs by name (partial match)
 */
async function searchClubs(query, limit = 20) {
  const regex = new RegExp(query, 'i');
  return await Club.find({ name: regex }).limit(limit);
}

/**
 * Add member to club
 */
async function addMemberToClub(clubId, userId, role = 'member') {
  const club = await Club.findById(clubId);
  
  if (!club) {
    throw new Error('Club not found');
  }
  
  // Check if user is already a member
  const existingMember = club.members.find(m => m.user.toString() === userId.toString());
  if (existingMember) {
    throw new Error('User is already a member');
  }
  
  club.members.push({
    user: userId,
    role,
    joinedAt: Date.now()
  });
  
  return await club.save();
}

/**
 * Remove member from club
 */
async function removeMemberFromClub(clubId, userId) {
  const club = await Club.findById(clubId);
  
  if (!club) {
    throw new Error('Club not found');
  }
  
  club.members = club.members.filter(m => m.user.toString() !== userId.toString());
  
  return await club.save();
}

/**
 * Update member role
 */
async function updateMemberRole(clubId, userId, newRole) {
  const club = await Club.findById(clubId);
  
  if (!club) {
    throw new Error('Club not found');
  }
  
  const member = club.members.find(m => m.user.toString() === userId.toString());
  if (!member) {
    throw new Error('User is not a member');
  }
  
  member.role = newRole;
  
  return await club.save();
}

/**
 * Add event to club
 */
async function addEventToClub(clubId, event) {
  const club = await Club.findById(clubId);
  
  if (!club) {
    throw new Error('Club not found');
  }
  
  club.events.push(event);
  
  return await club.save();
}

/**
 * Remove event from club
 */
async function removeEventFromClub(clubId, eventId) {
  const club = await Club.findById(clubId);
  
  if (!club) {
    throw new Error('Club not found');
  }
  
  club.events = club.events.filter(e => e._id.toString() !== eventId.toString());
  
  return await club.save();
}

/**
 * Get clubs by member
 */
async function getClubsByMember(userId, limit = 50, skip = 0) {
  return await Club.find({ 'members.user': userId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Update club information
 */
async function updateClub(clubId, updates) {
  const { _id, members, events, createdAt, ...safeUpdates } = updates;
  
  return await Club.findByIdAndUpdate(
    clubId,
    { ...safeUpdates, updatedAt: Date.now() },
    { new: true, runValidators: true }
  );
}

/**
 * Delete club
 */
async function deleteClub(clubId) {
  return await Club.findByIdAndDelete(clubId);
}

module.exports = {
  createClub,
  getClubById,
  getAllClubs,
  getClubsByCategory,
  searchClubs,
  addMemberToClub,
  removeMemberFromClub,
  updateMemberRole,
  addEventToClub,
  removeEventFromClub,
  getClubsByMember,
  updateClub,
  deleteClub
};
