# Backend Error Handling Enhancement - Complete Guide

## 🎯 Overview

This enhancement adds comprehensive error handling to CuBuzz backend with:
- ✅ **Global error middleware** for consistent error responses
- ✅ **Custom error classes** for different error types
- ✅ **Winston logger** replacing console.log/error
- ✅ **Joi validation** for request body validation
- ✅ **Async error handling** wrapper
- ✅ **Consistent JSON responses** with `{ success, message, data }`

---

## 📦 New Dependencies

```json
{
  "joi": "^17.x.x",      // Request validation
  "winston": "^3.x.x"    // Logging
}
```

**Installation:**
```bash
npm install joi winston
```

---

## 🏗️ New File Structure

```
src/
├── utils/
│   ├── logger.js           // Winston logger configuration
│   └── errors.js           // Custom error classes
├── middleware/
│   ├── errorHandler.js     // Global error middleware
│   └── validate.js         // Validation middleware
└── validators/
    ├── authValidators.js   // Auth validation schemas
    ├── postValidators.js   // Post validation schemas
    ├── clubValidators.js   // Club validation schemas
    └── userValidators.js   // User validation schemas
```

---

## 📝 Core Components

### 1. Logger (`src/utils/logger.js`)

**Features:**
- Console output with colors (development)
- File logging (error.log, combined.log)
- JSON format for easy parsing
- Log rotation (5MB max, 5 files)
- Custom emoji helpers

**Usage:**
```javascript
const logger = require('../utils/logger');

// Standard logging
logger.info('User created', { userId: '123', email: 'user@example.com' });
logger.warn('Rate limit approaching', { ip: req.ip });
logger.error('Database connection failed', { error: err.message });

// Custom emoji helpers
logger.request('GET /api/posts');           // 📥
logger.success('Post created', { id });     // ✅
logger.database('Saving user', { userId }); // 💾
logger.auth('Login attempt', { email });    // 🔐
logger.validation('Invalid input', { errors }); // ⚠️
```

**Log Files:**
- `logs/error.log` - Only errors (level: error)
- `logs/combined.log` - All logs (level: info+)
- Automatic rotation when file reaches 5MB

---

### 2. Custom Error Classes (`src/utils/errors.js`)

**Available Error Classes:**

```javascript
const {
  AppError,              // Base error class
  ValidationError,       // 400 - Request validation failed
  AuthenticationError,   // 401 - Authentication failed
  AuthorizationError,    // 403 - Access denied
  NotFoundError,         // 404 - Resource not found
  ConflictError,         // 409 - Resource conflict (duplicate)
  DatabaseError          // 500 - Database operation failed
} = require('../utils/errors');
```

**Usage:**
```javascript
// Throw custom errors in controllers
if (!user) {
  throw new NotFoundError('User');
}

if (existingEmail) {
  throw new ConflictError('Email already in use');
}

if (req.user.id !== resource.ownerId) {
  throw new AuthorizationError('You cannot edit this resource');
}

// Validation errors with details
throw new ValidationError('Invalid input', [
  { field: 'email', message: 'Email is required' },
  { field: 'password', message: 'Password too short' }
]);
```

---

### 3. Global Error Handler (`src/middleware/errorHandler.js`)

**Features:**
- Catches all errors from routes
- Returns consistent JSON format
- Handles specific error types (Mongoose, JWT, Multer)
- Logs errors with Winston
- Hides stack traces in production

**Error Response Format:**
```json
{
  "success": false,
  "message": "Error description",
  "errors": [              // Only for validation errors
    {
      "field": "email",
      "message": "Email is required"
    }
  ],
  "stack": "...",          // Only in development mode
  "details": {             // Only in development mode
    "name": "ValidationError",
    "code": 11000
  }
}
```

**Async Handler:**
Wraps async route handlers to automatically catch errors:

```javascript
const { asyncHandler } = require('../middleware/errorHandler');

// Instead of try-catch in every route
router.get('/users', asyncHandler(async (req, res) => {
  const users = await User.find();
  res.json({ success: true, data: users });
}));

// Errors automatically caught and passed to error handler
```

---

### 4. Validation Middleware (`src/middleware/validate.js`)

**Features:**
- Validates request body/query/params using Joi schemas
- Strips unknown properties
- Returns all validation errors (not just first)
- Handles FormData with JSON strings

**Usage:**
```javascript
const { validate, validateFormData } = require('../middleware/validate');
const { createPostSchema } = require('../validators/postValidators');

// Validate JSON body
router.post('/posts', 
  validate(createPostSchema),        // Validates req.body
  asyncHandler(postController.create)
);

// Validate query parameters
router.get('/posts', 
  validate(querySchema, 'query'),    // Validates req.query
  asyncHandler(postController.getAll)
);

// Validate FormData (handles JSON strings)
router.post('/posts/upload',
  upload.single('image'),
  validateFormData(createPostSchema),
  asyncHandler(postController.create)
);
```

---

### 5. Validation Schemas

#### Auth Validators (`src/validators/authValidators.js`)

```javascript
const { registerSchema, loginSchema } = require('../validators/authValidators');

// Register schema validates:
// - name: 2-100 chars
// - username: 3-30 chars, alphanumeric + underscore
// - email: valid email format
// - password: 6-100 chars
// - role: 'student' | 'faculty' | 'admin'
// - department, interests: optional

// Login schema validates:
// - email: required, valid format
// - password: required
```

#### Club Validators (`src/validators/clubValidators.js`)

```javascript
const { createClubSchema, createEventSchema } = require('../validators/clubValidators');

// Club schema validates:
// - name: 3-100 chars
// - description: 10-2000 chars
// - category: valid enum value (lowercase)

// Event schema validates:
// - title: 3-200 chars
// - date: must be in future
// - description, location: optional
```

#### Post Validators (`src/validators/postValidators.js`)

```javascript
const { createPostSchema, updatePostSchema, commentSchema } = require('../validators/postValidators');

// Post schema validates:
// - contentText: 1-5000 chars
// - hashtags, mentions: array or JSON string
// - visibility: 'public' | 'friends' | 'private'

// Comment schema validates:
// - text: 1-1000 chars
```

---

## 🚀 Implementation Examples

### Example 1: Auth Routes (Complete)

**File:** `src/routes/auth.js`

```javascript
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { asyncHandler } = require('../middleware/errorHandler');
const { validate } = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../validators/authValidators');
const { ConflictError, AuthenticationError } = require('../utils/errors');
const logger = require('../utils/logger');
const { createUser, findUserByEmail, findUserByUsername } = require('../dal/userDAL');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'keyboardcat';

// Register with validation
router.post('/register', 
  validate(registerSchema),           // Validate request body
  asyncHandler(async (req, res) => {  // Catch async errors
    const { username, name, email, password, bio, avatarUrl, department, interests, role } = req.body;
    
    logger.info('Registration attempt', { email, username });

    // Check duplicates - throw custom errors
    const existingEmail = await findUserByEmail(email);
    if (existingEmail) {
      throw new ConflictError('Email already in use');
    }

    const existingUsername = await findUserByUsername(username);
    if (existingUsername) {
      throw new ConflictError('Username already in use');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      username,
      name: name || username,
      email,
      passwordHash,
      bio,
      avatarUrl,
      department,
      interests,
      role
    });
    
    logger.success('User registered', { userId: user._id, email: user.email });
    
    // Consistent response format
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user
    });
  })
);

// Login with validation
router.post('/login', 
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    
    logger.auth('Login attempt', { email });

    const user = await findUserByEmail(email);
    if (!user) {
      throw new AuthenticationError('Invalid credentials');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new AuthenticationError('Invalid credentials');
    }

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    
    logger.success('User logged in', { userId: user._id, email: user.email });
    
    return res.json({ 
      success: true,
      message: 'Login successful',
      token, 
      user 
    });
  })
);

module.exports = router;
```

---

### Example 2: Club Routes (Complete)

**File:** `src/routes/clubs.js`

```javascript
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

// CRUD operations with validation
router.post('/', 
  validate(createClubSchema),
  asyncHandler(clubController.createClub)
);

router.get('/:id', asyncHandler(clubController.getClub));

// Membership
router.post('/:id/join', asyncHandler(clubController.joinClub));
router.post('/:id/leave', asyncHandler(clubController.leaveClub));

// Events with validation
router.post('/:id/events', 
  validate(createEventSchema),
  asyncHandler(clubController.createEvent)
);

module.exports = router;
```

---

### Example 3: Simplified Controller

**File:** `src/controllers/clubController.js` (excerpt)

```javascript
const clubDAL = require('../dal/clubDAL');
const logger = require('../utils/logger');
const { NotFoundError, AuthorizationError } = require('../utils/errors');

// No try-catch needed - asyncHandler catches errors
async function createClub(req, res) {
  const { name, description, category } = req.body;
  const userId = req.user.id;

  logger.request('Create club request', {
    userId,
    clubName: name,
    category
  });

  // Normalize category
  const normalizedCategory = category.toLowerCase();

  logger.database('Creating club', { name, category: normalizedCategory });

  // If DAL throws error, it's automatically caught by asyncHandler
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

  // Consistent response format
  return res.status(201).json({
    success: true,
    message: 'Club created successfully',
    data: populatedClub
  });
}

async function getClub(req, res) {
  const { id } = req.params;
  
  const club = await clubDAL.getClubById(id, true);
  
  // Throw custom error - will be caught by asyncHandler
  if (!club) {
    throw new NotFoundError('Club');
  }

  return res.json({
    success: true,
    data: club
  });
}

async function joinClub(req, res) {
  const { id } = req.params;
  const userId = req.user.id;

  const club = await clubDAL.getClubById(id);
  if (!club) {
    throw new NotFoundError('Club');
  }

  // ConflictError automatically returns 409 status
  const isMember = club.members.some(m => {
    const memberId = typeof m.user === 'object' ? m.user._id.toString() : m.user.toString();
    return memberId === userId;
  });
  
  if (isMember) {
    throw new ConflictError('You are already a member of this club');
  }

  const updatedClub = await clubDAL.addMemberToClub(id, userId, 'member');

  logger.success('User joined club', { userId, clubId: id });

  return res.json({ 
    success: true,
    message: 'Successfully joined club', 
    data: updatedClub 
  });
}

module.exports = {
  createClub,
  getClub,
  joinClub
  // ... other exports
};
```

---

## 🔧 Updated app.js

**File:** `src/app.js`

```javascript
const express = require('express');
const cors = require('cors');
const { verifyToken } = require('./middleware/auth');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');

const app = express();

// Request logging middleware
app.use((req, res, next) => {
  logger.request(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Socket.io setup (existing code)
// ...

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
});

// 404 handler (must be after all routes)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;
```

---

## 📋 Error Response Examples

### 1. Validation Error (400)

**Request:**
```bash
POST /api/auth/register
{
  "email": "invalid-email",
  "password": "123"
}
```

**Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "name",
      "message": "Name is required"
    },
    {
      "field": "username",
      "message": "Username is required"
    },
    {
      "field": "email",
      "message": "Please provide a valid email address"
    },
    {
      "field": "password",
      "message": "Password must be at least 6 characters long"
    }
  ]
}
```

### 2. Authentication Error (401)

**Request:**
```bash
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "wrongpassword"
}
```

**Response:**
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

### 3. Authorization Error (403)

**Request:**
```bash
DELETE /api/posts/123
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": false,
  "message": "You cannot delete this post"
}
```

### 4. Not Found Error (404)

**Request:**
```bash
GET /api/clubs/invalid-id
```

**Response:**
```json
{
  "success": false,
  "message": "Club not found"
}
```

### 5. Conflict Error (409)

**Request:**
```bash
POST /api/auth/register
{
  "username": "johndoe",
  "email": "existing@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": false,
  "message": "Email already in use"
}
```

### 6. Server Error (500)

**Response:**
```json
{
  "success": false,
  "message": "Database connection failed",
  "stack": "Error: connect ECONNREFUSED...",  // Only in development
  "details": {                                  // Only in development
    "name": "MongoNetworkError",
    "code": "ECONNREFUSED"
  }
}
```

---

## 🧪 Testing Error Handling

### Test Script Example

```javascript
const request = require('supertest');
const app = require('../src/app');

describe('Error Handling', () => {
  
  test('Validation error returns 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'invalid' });
    
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toBeDefined();
  });

  test('Authentication error returns 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@test.com', password: 'wrong' });
    
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('Not found error returns 404', async () => {
    const res = await request(app)
      .get('/api/nonexistent');
    
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('Duplicate email returns 409', async () => {
    // Create user first
    await request(app)
      .post('/api/auth/register')
      .send({ 
        username: 'test1',
        email: 'test@test.com', 
        password: 'password123' 
      });

    // Try to create with same email
    const res = await request(app)
      .post('/api/auth/register')
      .send({ 
        username: 'test2',
        email: 'test@test.com', 
        password: 'password123' 
      });
    
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });
});
```

---

## 📊 Migration Checklist

### For Each Route:

- [ ] Add `asyncHandler` wrapper to async routes
- [ ] Add `validate()` middleware before handlers
- [ ] Remove try-catch blocks from handlers
- [ ] Replace `console.log` with `logger.info/success`
- [ ] Replace `console.error` with `logger.error`
- [ ] Throw custom errors instead of `res.status().json()`
- [ ] Return consistent response format: `{ success, message, data }`

### Example Migration:

**Before:**
```javascript
router.post('/posts', async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({ message: 'Content required' });
    }
    
    console.log('Creating post');
    const post = await Post.create({ content });
    console.log('Post created');
    
    res.status(201).json(post);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ message: 'Failed' });
  }
});
```

**After:**
```javascript
router.post('/posts',
  validate(createPostSchema),
  asyncHandler(async (req, res) => {
    const { content } = req.body;
    
    logger.request('Creating post');
    const post = await Post.create({ content });
    logger.success('Post created', { postId: post._id });
    
    res.status(201).json({
      success: true,
      message: 'Post created',
      data: post
    });
  })
);
```

---

## 🎯 Benefits Summary

### 1. **Consistent Error Responses**
- All errors return same format: `{ success: false, message, errors? }`
- Frontend can handle errors uniformly

### 2. **Better Logging**
- All logs centralized in Winston
- Searchable JSON format
- Automatic log rotation
- File-based persistence

### 3. **Reduced Boilerplate**
- No try-catch in every route
- No manual validation in controllers
- Async errors caught automatically

### 4. **Better Security**
- Stack traces hidden in production
- Unknown fields stripped from requests
- Validation before DB operations

### 5. **Easier Debugging**
- Detailed logs with context
- Emoji indicators for quick scanning
- Error categorization (operational vs bugs)

### 6. **Maintainability**
- Centralized error handling logic
- Reusable validation schemas
- Type-safe with Joi schemas

---

## 🚀 Ready to Use

All components are now in place:
- ✅ Winston logger configured
- ✅ Custom error classes created
- ✅ Global error middleware added
- ✅ Validation schemas defined
- ✅ Example routes migrated (auth, clubs)

**Next Steps:**
1. Migrate remaining routes to new pattern
2. Update frontend to handle new response format
3. Add more validation schemas as needed
4. Monitor logs in `logs/` directory

**Server is ready to start with enhanced error handling!** 🎉
