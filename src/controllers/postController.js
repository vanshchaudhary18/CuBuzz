const postDAL = require('../dal/postDAL');
const commentDAL = require('../dal/commentDAL');
const likeDAL = require('../dal/likeDAL');
const userDAL = require('../dal/userDAL');

/**
 * Get feed for authenticated user
 * Filters by department and interests
 */
async function getFeed(req, res) {
  try {
    const userId = req.user.id;
    const { limit = 20, skip = 0, filter = 'recent' } = req.query;

    const user = await userDAL.findUserById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let posts;

    switch (filter) {
      case 'department':
        if (!user.department) {
          return res.status(400).json({ message: 'User has no department set' });
        }
        posts = await postDAL.getPostsByDepartment(user.department, parseInt(limit), parseInt(skip));
        break;

      case 'interests':
        if (!user.interests || user.interests.length === 0) {
          return res.status(400).json({ message: 'User has no interests set' });
        }
        // Get posts from all interests
        const allPosts = await Promise.all(
          user.interests.map(interest => postDAL.getPostsByInterest(interest, parseInt(limit), parseInt(skip)))
        );
        // Flatten and remove duplicates
        const uniquePosts = [...new Map(
          allPosts.flat().map(post => [post._id.toString(), post])
        ).values()];
        posts = uniquePosts.slice(0, parseInt(limit));
        break;

      case 'recent':
      default:
        posts = await postDAL.getRecentPosts(parseInt(limit), parseInt(skip));
        break;
    }

    return res.json({ posts, count: posts.length, filter });
  } catch (error) {
    console.error('Get feed error:', error);
    return res.status(500).json({ message: 'Failed to get feed', error: error.message });
  }
}

/**
 * Create new post
 */
async function createPost(req, res) {
  try {
    console.log('📥 Received post request:', {
      body: req.body,
      file: req.file ? { 
        fieldname: req.file.fieldname,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        hasPath: !!req.file.path,
        hasLocation: !!req.file.location
      } : null,
      userId: req.user.id
    });

    const { contentText, hashtags, mentions } = req.body;
    const userId = req.user.id;

    if (!contentText || contentText.trim().length === 0) {
      return res.status(400).json({ message: 'Content text is required' });
    }

    // Parse hashtags and mentions if they're JSON strings
    let parsedHashtags = [];
    let parsedMentions = [];

    try {
      parsedHashtags = typeof hashtags === 'string' && hashtags.startsWith('[') 
        ? JSON.parse(hashtags) 
        : (Array.isArray(hashtags) ? hashtags : []);
    } catch (e) {
      console.warn('Failed to parse hashtags:', e);
      parsedHashtags = [];
    }

    try {
      parsedMentions = typeof mentions === 'string' && mentions.startsWith('[')
        ? JSON.parse(mentions)
        : (Array.isArray(mentions) ? mentions : []);
      
      // Convert usernames to user IDs
      if (parsedMentions.length > 0) {
        const mentionUserIds = [];
        for (let mention of parsedMentions) {
          // Remove @ symbol if present
          const username = mention.replace('@', '').trim();
          if (username) {
            try {
              const user = await userDAL.findUserByUsername(username);
              if (user) {
                mentionUserIds.push(user._id.toString());
              }
            } catch (err) {
              console.warn(`User not found for mention: ${username}`);
            }
          }
        }
        parsedMentions = mentionUserIds;
      }
    } catch (e) {
      console.warn('Failed to parse mentions:', e);
      parsedMentions = [];
    }

    // Handle image upload
    let imageUrl = '';
    if (req.file) {
      // S3 upload (multer-s3 adds location property)
      if (req.file.location) {
        imageUrl = req.file.location;
        console.log('✅ S3 upload:', imageUrl);
      } 
      // Local upload (regular multer adds path property)
      else if (req.file.path) {
        imageUrl = `/uploads/${req.file.filename}`;
        console.log('✅ Local upload:', imageUrl);
      } else if (req.file.filename) {
        imageUrl = `/uploads/${req.file.filename}`;
        console.log('✅ Local upload (fallback):', imageUrl);
      }
    }

    console.log('💾 Creating post with:', {
      authorId: userId,
      contentText,
      imageUrl,
      hashtags: parsedHashtags,
      mentions: parsedMentions
    });

    const post = await postDAL.createPost({
      authorId: userId,
      contentText,
      imageUrl,
      hashtags: parsedHashtags,
      mentions: parsedMentions
    });

    // Populate author details
    const populatedPost = await postDAL.getPostById(post._id);

    // Emit Socket.io event
    if (req.io) {
      req.io.emit('newPost', { post: populatedPost });
    }

    return res.status(201).json(populatedPost);
  } catch (error) {
    console.error('Create post error:', error);
    return res.status(500).json({ message: 'Failed to create post', error: error.message });
  }
}

/**
 * Get single post by ID
 */
async function getPost(req, res) {
  try {
    const { id } = req.params;

    const post = await postDAL.getPostById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    return res.json(post);
  } catch (error) {
    console.error('Get post error:', error);
    return res.status(500).json({ message: 'Failed to get post', error: error.message });
  }
}

/**
 * Update post (author only)
 */
async function updatePost(req, res) {
  try {
    const { id } = req.params;
    const { contentText, hashtags } = req.body;
    const userId = req.user.id;

    const post = await postDAL.getPostById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is the author
    if (post.author._id.toString() !== userId) {
      return res.status(403).json({ message: 'Only the author can edit this post' });
    }

    const updates = {};
    if (contentText) updates.contentText = contentText;
    if (hashtags) updates.hashtags = hashtags;

    const updatedPost = await postDAL.updatePost(id, updates);

    return res.json(updatedPost);
  } catch (error) {
    console.error('Update post error:', error);
    return res.status(500).json({ message: 'Failed to update post', error: error.message });
  }
}

/**
 * Delete post (author or admin)
 */
async function deletePost(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const post = await postDAL.getPostById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is author or admin
    if (post.author._id.toString() !== userId && userRole !== 'admin') {
      return res.status(403).json({ message: 'Only the author or admin can delete this post' });
    }

    await postDAL.deletePost(id);

    return res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    return res.status(500).json({ message: 'Failed to delete post', error: error.message });
  }
}

/**
 * Add comment to post
 */
async function addComment(req, res) {
  try {
    const { id } = req.params;
    const { contentText } = req.body;
    const userId = req.user.id;

    if (!contentText || contentText.trim().length === 0) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const post = await postDAL.getPostById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = await commentDAL.createComment({
      postId: id,
      authorId: userId,
      contentText
    });

    // Populate author details
    const populatedComment = await commentDAL.getCommentById(comment._id);

    // Emit Socket.io event
    if (req.io) {
      req.io.emit('newComment', { postId: id, comment: populatedComment });
    }

    return res.status(201).json(populatedComment);
  } catch (error) {
    console.error('Add comment error:', error);
    return res.status(500).json({ message: 'Failed to add comment', error: error.message });
  }
}

/**
 * Get comments for post
 */
async function getComments(req, res) {
  try {
    const { id } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const comments = await commentDAL.getCommentsByPost(id, parseInt(limit), parseInt(skip));

    return res.json({ comments, count: comments.length });
  } catch (error) {
    console.error('Get comments error:', error);
    return res.status(500).json({ message: 'Failed to get comments', error: error.message });
  }
}

/**
 * Toggle like on post
 */
async function toggleLike(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await postDAL.getPostById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const result = await likeDAL.toggleLike({ postId: id, userId });

    // Get updated post with new like count
    const updatedPost = await postDAL.getPostById(id);

    // Emit Socket.io event
    if (req.io) {
      req.io.emit('postLiked', { 
        postId: id, 
        userId, 
        liked: result.liked,
        likesCount: updatedPost.likesCount 
      });
    }

    return res.json({ 
      message: result.message, 
      liked: result.liked,
      likesCount: updatedPost.likesCount
    });
  } catch (error) {
    console.error('Toggle like error:', error);
    return res.status(500).json({ message: 'Failed to toggle like', error: error.message });
  }
}

/**
 * Get department feed
 */
async function getDepartmentFeed(req, res) {
  try {
    const userId = req.user.id;
    const { limit = 20, skip = 0 } = req.query;

    const user = await userDAL.findUserById(userId);
    if (!user || !user.department) {
      return res.status(400).json({ message: 'User has no department set' });
    }

    const posts = await postDAL.getPostsByDepartment(user.department, parseInt(limit), parseInt(skip));
    return res.json({ posts, count: posts.length, department: user.department });
  } catch (error) {
    console.error('Get department feed error:', error);
    return res.status(500).json({ message: 'Failed to get department feed', error: error.message });
  }
}

/**
 * Get interests feed
 */
async function getInterestsFeed(req, res) {
  try {
    const userId = req.user.id;
    const { limit = 20, skip = 0 } = req.query;

    const user = await userDAL.findUserById(userId);
    if (!user || !user.interests || user.interests.length === 0) {
      return res.status(400).json({ message: 'User has no interests set' });
    }

    // Get posts from all interests
    const allPosts = await Promise.all(
      user.interests.map(interest => postDAL.getPostsByInterest(interest, parseInt(limit), parseInt(skip)))
    );
    
    // Flatten and remove duplicates
    const uniquePosts = [...new Map(
      allPosts.flat().map(post => [post._id.toString(), post])
    ).values()];
    
    const posts = uniquePosts.slice(0, parseInt(limit));
    return res.json({ posts, count: posts.length, interests: user.interests });
  } catch (error) {
    console.error('Get interests feed error:', error);
    return res.status(500).json({ message: 'Failed to get interests feed', error: error.message });
  }
}

module.exports = {
  getFeed,
  getDepartmentFeed,
  getInterestsFeed,
  createPost,
  getPost,
  updatePost,
  deletePost,
  addComment,
  getComments,
  toggleLike
};
