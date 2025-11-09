const User = require('../models/User');
const { uploadToS3 } = require('../utils/s3');

/**
 * Get current user's profile
 */
exports.getCurrentProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id) // Fixed: use id not userId
      .select('-password')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get current profile error:', error);
    res.status(500).json({ message: 'Error fetching profile', error: error.message });
  }
};

/**
 * Get user by ID (public profile)
 */
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -email')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({ message: 'Error fetching user', error: error.message });
  }
};

/**
 * Update user profile
 * Only allows updating safe fields: name, bio, department, interests
 * Does NOT allow updating: email, username, password, role
 */
exports.updateProfile = async (req, res) => {
  try {
    console.log('📥 Profile update request:', {
      userId: req.user.id,
      body: req.body
    });

    const { name, bio, department, interests, avatarUrl } = req.body;
    const userId = req.user.id;

    console.log('� Updating profile for user:', userId);

    // Build update object with only allowed fields
    const updateData = {};
    
    // Name validation
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({ message: 'Name cannot be empty' });
      }
      if (name.length > 100) {
        return res.status(400).json({ message: 'Name too long (max 100 characters)' });
      }
      updateData.name = name.trim();
    }
    
    // Bio validation
    if (bio !== undefined) {
      if (typeof bio === 'string' && bio.length > 500) {
        return res.status(400).json({ message: 'Bio too long (max 500 characters)' });
      }
      updateData.bio = bio;
    }
    
    // Department validation
    if (department !== undefined) {
      if (typeof department === 'string' && department.length > 100) {
        return res.status(400).json({ message: 'Department name too long' });
      }
      updateData.department = department;
    }
    
    // Interests validation
    if (interests !== undefined) {
      let parsedInterests;
      try {
        parsedInterests = Array.isArray(interests) 
          ? interests 
          : (typeof interests === 'string' ? JSON.parse(interests) : []);
        
        if (!Array.isArray(parsedInterests)) {
          return res.status(400).json({ message: 'Interests must be an array' });
        }
        
        if (parsedInterests.length > 20) {
          return res.status(400).json({ message: 'Too many interests (max 20)' });
        }
        
        updateData.interests = parsedInterests.map(i => String(i).trim()).filter(Boolean);
      } catch (e) {
        return res.status(400).json({ message: 'Invalid interests format' });
      }
    }

    // Avatar URL (if provided via URL, not file upload)
    if (avatarUrl !== undefined) {
      updateData.avatarUrl = avatarUrl;
    }

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    console.log('💾 Updating profile with:', updateData);

    // Update user
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password -passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found after update' });
    }

    console.log('✅ Profile updated successfully');

    res.json({ 
      message: 'Profile updated successfully', 
      user 
    });
  } catch (error) {
    console.error('❌ Update profile error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: messages 
      });
    }

    res.status(500).json({ 
      message: 'Error updating profile', 
      error: error.message 
    });
  }
};

/**
 * Update user avatar
 * Accepts image file upload (JPEG, PNG, GIF, WebP)
 * Max size: 5MB
 */
exports.updateAvatar = async (req, res) => {
  try {
    console.log('📥 Avatar update request:', {
      userId: req.user.id,
      file: req.file ? {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : null
    });

    if (!req.file) {
      console.log('❌ No file provided');
      return res.status(400).json({ message: 'No avatar file provided' });
    }

    const userId = req.user.id;
    console.log('🔍 Updating avatar for user:', userId);

    let avatarUrl;

    // Upload to S3 if configured, otherwise use local storage
    if (process.env.AWS_BUCKET_NAME && process.env.AWS_ACCESS_KEY_ID) {
      console.log('☁️  Uploading to S3...');
      avatarUrl = await uploadToS3(req.file);
    } else {
      console.log('💾 Saving locally...');
      avatarUrl = `/uploads/${req.file.filename}`;
    }

    console.log('📸 Avatar URL:', avatarUrl);

    // Update user avatar
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { avatarUrl } },
      { new: true }
    ).select('-password -passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found after update' });
    }

    console.log('✅ Avatar updated successfully');

    res.json({ 
      message: 'Avatar updated successfully', 
      avatarUrl,
      user 
    });
  } catch (error) {
    console.error('❌ Update avatar error:', error);
    
    // Handle multer errors
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum size is 5MB' });
    }
    
    res.status(500).json({ 
      message: 'Error updating avatar', 
      error: error.message 
    });
  }
};
