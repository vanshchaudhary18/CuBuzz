# Error Handling - Quick Reference Card

## 🚀 Quick Start

### 1. Import What You Need
```javascript
const { asyncHandler } = require('../middleware/errorHandler');
const { validate } = require('../middleware/validate');
const { NotFoundError, ConflictError, AuthorizationError } = require('../utils/errors');
const logger = require('../utils/logger');
```

### 2. Wrap Your Routes
```javascript
// Simple route
router.get('/resource/:id', 
  asyncHandler(async (req, res) => {
    // Your code here
  })
);

// With validation
router.post('/resource', 
  validate(resourceSchema),
  asyncHandler(async (req, res) => {
    // Your code here
  })
);
```

### 3. Use Logger Instead of Console
```javascript
logger.request('Creating resource');   // 📥
logger.success('Resource created');    // ✅
logger.database('Saving to DB');       // 💾
logger.auth('Login attempt');          // 🔐
logger.validation('Invalid input');    // ⚠️
logger.error('Something failed');      // ❌
```

### 4. Throw Custom Errors
```javascript
if (!resource) throw new NotFoundError('Resource');
if (exists) throw new ConflictError('Already exists');
if (!authorized) throw new AuthorizationError();
```

### 5. Return Consistent Responses
```javascript
res.json({
  success: true,
  message: 'Operation successful',
  data: result
});
```

---

## 📦 Custom Error Classes

```javascript
// 400 - Bad Request
throw new ValidationError('Invalid input', [
  { field: 'email', message: 'Email required' }
]);

// 401 - Unauthorized
throw new AuthenticationError('Invalid credentials');

// 403 - Forbidden
throw new AuthorizationError('Access denied');

// 404 - Not Found
throw new NotFoundError('User');

// 409 - Conflict
throw new ConflictError('Email already exists');

// 500 - Server Error
throw new DatabaseError('Connection failed');
```

---

## ✅ Validation Schemas

### Create Schema
```javascript
const Joi = require('joi');

const schema = Joi.object({
  name: Joi.string().min(3).max(100).required(),
  email: Joi.string().email().required(),
  age: Joi.number().min(18).optional(),
  tags: Joi.array().items(Joi.string()).max(10)
});

module.exports = { schema };
```

### Use Schema
```javascript
router.post('/route', 
  validate(schema),
  asyncHandler(handler)
);
```

---

## 🎯 Response Formats

### Success
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

### Validation Error
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Email is required" }
  ]
}
```

### Simple Error
```json
{
  "success": false,
  "message": "Resource not found"
}
```

---

## 🔍 Common Patterns

### CRUD Operations

**Create:**
```javascript
router.post('/', validate(createSchema), asyncHandler(async (req, res) => {
  logger.request('Creating resource');
  const resource = await Model.create(req.body);
  logger.success('Created', { id: resource._id });
  
  res.status(201).json({
    success: true,
    message: 'Created successfully',
    data: resource
  });
}));
```

**Read:**
```javascript
router.get('/:id', asyncHandler(async (req, res) => {
  const resource = await Model.findById(req.params.id);
  if (!resource) throw new NotFoundError('Resource');
  
  res.json({ success: true, data: resource });
}));
```

**Update:**
```javascript
router.put('/:id', validate(updateSchema), asyncHandler(async (req, res) => {
  const resource = await Model.findById(req.params.id);
  if (!resource) throw new NotFoundError('Resource');
  
  if (resource.ownerId !== req.user.id) {
    throw new AuthorizationError('Cannot edit this resource');
  }
  
  Object.assign(resource, req.body);
  await resource.save();
  
  res.json({
    success: true,
    message: 'Updated successfully',
    data: resource
  });
}));
```

**Delete:**
```javascript
router.delete('/:id', asyncHandler(async (req, res) => {
  const resource = await Model.findById(req.params.id);
  if (!resource) throw new NotFoundError('Resource');
  
  if (resource.ownerId !== req.user.id) {
    throw new AuthorizationError();
  }
  
  await resource.remove();
  
  res.json({
    success: true,
    message: 'Deleted successfully'
  });
}));
```

---

## 📝 Validation Quick Reference

```javascript
// Strings
Joi.string()
  .min(3)           // Minimum length
  .max(100)         // Maximum length
  .email()          // Email format
  .uri()            // URL format
  .pattern(/^[a-z]+$/)  // Regex pattern
  .required()       // Required field
  .optional()       // Optional field
  .allow('')        // Allow empty string

// Numbers
Joi.number()
  .min(0)
  .max(100)
  .integer()
  .positive()

// Dates
Joi.date()
  .min('now')       // Future dates only
  .max('2030-12-31')

// Arrays
Joi.array()
  .items(Joi.string())
  .min(1)
  .max(10)
  .unique()

// Enums
Joi.string()
  .valid('option1', 'option2', 'option3')

// Alternatives (OR)
Joi.alternatives()
  .try(
    Joi.array(),
    Joi.string()
  )
```

---

## 🔧 Logger Methods

```javascript
// Standard levels
logger.info('message', { context });
logger.warn('warning', { details });
logger.error('error', { error });

// Custom helpers
logger.request('GET /api/users');
logger.success('User created', { userId });
logger.database('Saving user', { email });
logger.auth('Login attempt', { email });
logger.validation('Invalid input', { errors });
```

---

## ⚡ Pro Tips

1. **Always use asyncHandler** for async routes
2. **Validate early** - use validate() middleware
3. **Throw errors** - don't return res.status()
4. **Log context** - include relevant IDs, emails, etc.
5. **Consistent responses** - always include success flag
6. **Specific errors** - use appropriate error classes
7. **Hide sensitive data** - don't log passwords, tokens

---

## 🧪 Testing Checklist

- [ ] Try invalid data - should get 400 with validation errors
- [ ] Try without auth - should get 401
- [ ] Try to access others' resources - should get 403
- [ ] Try non-existent ID - should get 404
- [ ] Try duplicate data - should get 409
- [ ] Check logs/combined.log - should see structured logs
- [ ] Check logs/error.log - should see errors only

---

## 📚 Documentation Files

- `ERROR_HANDLING_GUIDE.md` - Complete guide
- `ERROR_HANDLING_TESTS.md` - Test instructions
- `ERROR_HANDLING_SUMMARY.md` - Overview
- `MIGRATION_EXAMPLE.js` - Before/after examples

---

## 🎯 Remember

✅ No try-catch needed with asyncHandler  
✅ Validation happens before your code runs  
✅ Errors are caught and formatted automatically  
✅ Logger replaces all console.log/error  
✅ Responses are consistent across all endpoints  

**Keep it simple. Let the middleware do the work!** 🚀
