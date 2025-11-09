// ================================================
// EXAMPLE: How to Migrate Routes to New Error Handling
// ================================================

// OLD WAY (Before)
// ================

const express = require('express');
const router = express.Router();

router.post('/posts', async (req, res) => {
  try {
    const { contentText, hashtags } = req.body;
    
    // Manual validation
    if (!contentText) {
      return res.status(400).json({ message: 'Content is required' });
    }
    
    if (contentText.length > 5000) {
      return res.status(400).json({ message: 'Content too long' });
    }
    
    // Log with console
    console.log('Creating post:', contentText);
    
    const post = await Post.create({ contentText, hashtags });
    
    console.log('Post created:', post._id);
    
    // Inconsistent response format
    res.status(201).json(post);
    
  } catch (error) {
    console.error('Create post error:', error);
    
    // Manual error type checking
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Duplicate post' });
    }
    
    return res.status(500).json({ message: 'Failed to create post' });
  }
});

router.get('/posts/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    // Manual null check
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    
    res.json(post);
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: 'Failed to get post' });
  }
});

module.exports = router;


// NEW WAY (After)
// ================

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { validate } = require('../middleware/validate');
const { createPostSchema } = require('../validators/postValidators');
const { NotFoundError } = require('../utils/errors');
const logger = require('../utils/logger');

// ✅ No try-catch needed
// ✅ Automatic validation
// ✅ Consistent error handling
// ✅ Professional logging
// ✅ Consistent response format

router.post('/posts',
  validate(createPostSchema),              // Validates request automatically
  asyncHandler(async (req, res) => {       // Catches async errors automatically
    const { contentText, hashtags } = req.body;
    
    // Log with Winston
    logger.request('Creating post', { userId: req.user?.id });
    
    const post = await Post.create({ contentText, hashtags });
    
    logger.success('Post created', { postId: post._id });
    
    // Consistent response format
    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      data: post
    });
  })
);

router.get('/posts/:id',
  asyncHandler(async (req, res) => {
    const post = await Post.findById(req.params.id);
    
    // Throw custom error - automatically handled
    if (!post) {
      throw new NotFoundError('Post');
    }
    
    res.json({
      success: true,
      data: post
    });
  })
);

module.exports = router;


// ================================================
// VALIDATION SCHEMA EXAMPLE
// ================================================

// Create file: src/validators/postValidators.js

const Joi = require('joi');

const createPostSchema = Joi.object({
  contentText: Joi.string()
    .min(1)
    .max(5000)
    .required()
    .messages({
      'string.min': 'Post content cannot be empty',
      'string.max': 'Post content cannot exceed 5000 characters',
      'any.required': 'Post content is required'
    }),
  
  hashtags: Joi.array()
    .items(Joi.string())
    .max(10)
    .optional(),
  
  mentions: Joi.array()
    .items(Joi.string())
    .max(20)
    .optional()
});

module.exports = { createPostSchema };


// ================================================
// CONTROLLER EXAMPLE
// ================================================

// OLD: With try-catch
async function createPost(req, res) {
  try {
    const { contentText } = req.body;
    console.log('Creating post');
    const post = await Post.create({ contentText });
    res.json(post);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ message: 'Failed' });
  }
}

// NEW: No try-catch, use custom errors
const logger = require('../utils/logger');
const { NotFoundError, AuthorizationError } = require('../utils/errors');

async function createPost(req, res) {
  const { contentText } = req.body;
  
  logger.request('Creating post', { userId: req.user.id });
  
  const post = await Post.create({ contentText });
  
  logger.success('Post created', { postId: post._id });
  
  res.status(201).json({
    success: true,
    message: 'Post created successfully',
    data: post
  });
}

async function deletePost(req, res) {
  const { id } = req.params;
  
  const post = await Post.findById(id);
  
  if (!post) {
    throw new NotFoundError('Post');
  }
  
  if (post.author.toString() !== req.user.id) {
    throw new AuthorizationError('You cannot delete this post');
  }
  
  await post.remove();
  
  logger.info('Post deleted', { postId: id });
  
  res.json({
    success: true,
    message: 'Post deleted successfully'
  });
}


// ================================================
// BENEFITS OF NEW APPROACH
// ================================================

/*
1. LESS CODE
   - No try-catch blocks
   - No manual validation
   - No manual error type checking

2. CONSISTENT
   - All responses have same format
   - All errors handled the same way
   - All logs structured identically

3. MAINTAINABLE
   - Validation schemas reusable
   - Error handling centralized
   - Easy to add new routes

4. PROFESSIONAL
   - Proper logging with Winston
   - HTTP status codes correct
   - Security best practices

5. TESTABLE
   - Predictable error responses
   - Easy to mock validation
   - Clear separation of concerns
*/


// ================================================
// MIGRATION STEPS FOR EACH ROUTE
// ================================================

/*
1. Add asyncHandler wrapper:
   router.get('/path', asyncHandler(async (req, res) => { ... }))

2. Add validate middleware if needed:
   router.post('/path', validate(schema), asyncHandler(...))

3. Remove try-catch block

4. Replace console.log with logger:
   console.log() → logger.info()
   console.error() → logger.error()

5. Replace res.status().json() with throw:
   res.status(404).json({ message: 'Not found' })
   → throw new NotFoundError('Resource')

6. Use consistent response format:
   res.json({ success: true, message: '...', data: ... })

7. Test the route!
*/
