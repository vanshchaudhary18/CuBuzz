const User = require('../models/User');

/**
 * Create a new user
 */
async function createUser({ username, email, passwordHash, bio, avatarUrl, department, interests, role }) {
  const user = new User({
    username,
    email,
    passwordHash,
    bio,
    avatarUrl,
    department,
    interests,
    role
  });
  
  return await user.save();
}

/**
 * Find user by email
 */
async function findUserByEmail(email) {
  return await User.findOne({ email: email.toLowerCase() });
}

/**
 * Find user by username
 */
async function findUserByUsername(username) {
  return await User.findOne({ username });
}

/**
 * Find user by ID
 */
async function findUserById(userId) {
  return await User.findById(userId);
}

/**
 * Update user information
 */
async function updateUser(userId, updates) {
  // Remove fields that shouldn't be updated directly
  const { _id, createdAt, ...safeUpdates } = updates;
  
  return await User.findByIdAndUpdate(
    userId,
    { ...safeUpdates, updatedAt: Date.now() },
    { new: true, runValidators: true }
  );
}

/**
 * Get users by department
 */
async function getUsersByDepartment(department, limit = 50, skip = 0) {
  return await User.find({ department })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Get users by interest
 */
async function getUsersByInterest(interest, limit = 50, skip = 0) {
  return await User.find({ interests: interest })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
}

/**
 * Search users by username or email (partial match)
 */
async function searchUsers(query, limit = 20) {
  const regex = new RegExp(query, 'i');
  return await User.find({
    $or: [
      { username: regex },
      { email: regex }
    ]
  }).limit(limit);
}

/**
 * Delete user by ID
 */
async function deleteUser(userId) {
  return await User.findByIdAndDelete(userId);
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserByUsername,
  findUserById,
  updateUser,
  getUsersByDepartment,
  getUsersByInterest,
  searchUsers,
  deleteUser
};
