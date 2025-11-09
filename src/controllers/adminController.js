const postDAL = require('../dal/postDAL');
const userDAL = require('../dal/userDAL');
const clubDAL = require('../dal/clubDAL');

/**
 * Admin: Delete any post
 */
async function deletePost(req, res) {
  try {
    const { id } = req.params;

    const post = await postDAL.getPostById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    await postDAL.deletePost(id);

    return res.json({ message: 'Post deleted successfully by admin' });
  } catch (error) {
    console.error('Admin delete post error:', error);
    return res.status(500).json({ message: 'Failed to delete post', error: error.message });
  }
}

/**
 * Admin: Delete any user
 */
async function deleteUser(req, res) {
  try {
    const { id } = req.params;

    const user = await userDAL.findUserById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admin from deleting themselves
    if (id === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    await userDAL.deleteUser(id);

    return res.json({ message: 'User deleted successfully by admin' });
  } catch (error) {
    console.error('Admin delete user error:', error);
    return res.status(500).json({ message: 'Failed to delete user', error: error.message });
  }
}

/**
 * Admin: Get all users
 */
async function getAllUsers(req, res) {
  try {
    const { limit = 100, skip = 0, search } = req.query;

    let users;
    if (search) {
      users = await userDAL.searchUsers(search, parseInt(limit));
    } else {
      // Get recent users
      const User = require('../models/User');
      users = await User.find()
        .sort({ createdAt: -1 })
        .skip(parseInt(skip))
        .limit(parseInt(limit))
        .select('-passwordHash');
    }

    return res.json({ users, count: users.length });
  } catch (error) {
    console.error('Admin get users error:', error);
    return res.status(500).json({ message: 'Failed to get users', error: error.message });
  }
}

/**
 * Admin: Get all posts
 */
async function getAllPosts(req, res) {
  try {
    const { limit = 100, skip = 0 } = req.query;

    const posts = await postDAL.getRecentPosts(parseInt(limit), parseInt(skip));

    return res.json({ posts, count: posts.length });
  } catch (error) {
    console.error('Admin get posts error:', error);
    return res.status(500).json({ message: 'Failed to get posts', error: error.message });
  }
}

/**
 * Admin: Delete club
 */
async function deleteClub(req, res) {
  try {
    const { id } = req.params;

    const club = await clubDAL.getClubById(id);
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }

    await clubDAL.deleteClub(id);

    return res.json({ message: 'Club deleted successfully by admin' });
  } catch (error) {
    console.error('Admin delete club error:', error);
    return res.status(500).json({ message: 'Failed to delete club', error: error.message });
  }
}

/**
 * Admin: Get dashboard stats
 */
async function getDashboardStats(req, res) {
  try {
    const User = require('../models/User');
    const Post = require('../models/Post');
    const Club = require('../models/Club');
    const Comment = require('../models/Comment');

    const [
      totalUsers,
      totalPosts,
      totalClubs,
      totalComments
    ] = await Promise.all([
      User.countDocuments(),
      Post.countDocuments(),
      Club.countDocuments(),
      Comment.countDocuments()
    ]);

    return res.json({
      stats: {
        totalUsers,
        totalPosts,
        totalClubs,
        totalComments
      }
    });
  } catch (error) {
    console.error('Admin get stats error:', error);
    return res.status(500).json({ message: 'Failed to get stats', error: error.message });
  }
}

module.exports = {
  deletePost,
  deleteUser,
  getAllUsers,
  getAllPosts,
  deleteClub,
  getDashboardStats
};
