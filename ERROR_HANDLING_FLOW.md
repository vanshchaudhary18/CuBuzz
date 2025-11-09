# Error Handling Flow Diagram

## 📊 Request Flow with Error Handling

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT REQUEST                               │
│              POST /api/clubs                                     │
│              { name: "AB", category: "invalid" }                 │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   EXPRESS MIDDLEWARE                             │
│   1. CORS                                                        │
│   2. Body Parser (express.json)                                  │
│   3. Request Logger                                              │
│      logger.request('POST /api/clubs')  📥                       │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   ROUTE MATCHING                                 │
│   router.post('/clubs', ...)                                     │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              AUTHENTICATION MIDDLEWARE                           │
│   verifyToken(req, res, next)                                    │
│   - Checks Authorization header                                  │
│   - Verifies JWT token                                           │
│   - Sets req.user                                                │
│                                                                  │
│   ❌ If fails → throw AuthenticationError(401)                   │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              VALIDATION MIDDLEWARE                               │
│   validate(createClubSchema)                                     │
│                                                                  │
│   Checks:                                                        │
│   ❌ name: "AB" → TOO SHORT (min 3)                             │
│   ❌ category: "invalid" → NOT IN ENUM                          │
│                                                                  │
│   logger.validation('Validation failed')  ⚠️                     │
│                                                                  │
│   throw ValidationError(400, [                                   │
│     { field: 'name', message: '...' },                          │
│     { field: 'category', message: '...' }                       │
│   ])                                                             │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              ASYNC HANDLER WRAPPER                               │
│   asyncHandler(controllerFunction)                               │
│   - Wraps controller in Promise.resolve()                        │
│   - Catches any errors                                           │
│   - Passes errors to next(error)                                 │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                        [IF VALID]
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   CONTROLLER                                     │
│   async function createClub(req, res) {                          │
│     logger.request('Creating club') 📥                           │
│                                                                  │
│     // No try-catch needed!                                      │
│     const club = await clubDAL.create(req.body);                 │
│                                                                  │
│     logger.success('Club created') ✅                            │
│                                                                  │
│     res.json({ success: true, data: club });                     │
│   }                                                              │
│                                                                  │
│   If error occurs → asyncHandler catches it                      │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                   [IF ERROR OCCURS]
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│              GLOBAL ERROR HANDLER                                │
│   errorHandler(err, req, res, next)                              │
│                                                                  │
│   1. Logs error with Winston                                     │
│      logger.error('Error occurred', { stack, path })             │
│                                                                  │
│   2. Determines status code:                                     │
│      - ValidationError → 400                                     │
│      - AuthenticationError → 401                                 │
│      - AuthorizationError → 403                                  │
│      - NotFoundError → 404                                       │
│      - ConflictError → 409                                       │
│      - Others → 500                                              │
│                                                                  │
│   3. Formats response:                                           │
│      {                                                           │
│        success: false,                                           │
│        message: "Validation failed",                             │
│        errors: [...]  // If validation error                     │
│      }                                                           │
│                                                                  │
│   4. Hides stack trace in production                             │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   RESPONSE TO CLIENT                             │
│   Status: 400 Bad Request                                        │
│   {                                                              │
│     "success": false,                                            │
│     "message": "Validation failed",                              │
│     "errors": [                                                  │
│       {                                                          │
│         "field": "name",                                         │
│         "message": "Club name must be at least 3 chars"          │
│       },                                                         │
│       {                                                          │
│         "field": "category",                                     │
│         "message": "Category must be one of: ..."                │
│       }                                                          │
│     ]                                                            │
│   }                                                              │
└─────────────────────────────────────────────────────────────────┘


## 🔄 Success Flow

```
CLIENT → MIDDLEWARE → AUTH ✓ → VALIDATE ✓ → CONTROLLER → DB
                                                    ↓
                                                logger.success ✅
                                                    ↓
                                              RESPONSE 200/201
                                              {
                                                success: true,
                                                data: {...}
                                              }
```


## ❌ Error Flow

```
CLIENT → MIDDLEWARE → AUTH/VALIDATE/CONTROLLER
                            ↓
                      [Error thrown]
                            ↓
                    asyncHandler catches
                            ↓
                    Global Error Handler
                            ↓
                       logger.error ❌
                            ↓
                    Determine status code
                            ↓
                     Format response
                            ↓
                    RESPONSE 4xx/5xx
                    {
                      success: false,
                      message: "..."
                    }
```


## 📝 Error Type Decision Tree

```
                    [ERROR THROWN]
                          │
          ┌───────────────┼───────────────┐
          │               │               │
    [Operational]   [Programming]   [External]
          │               │               │
          ▼               ▼               ▼
    ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
    │ Known Error │ │ Unknown Bug │ │ Third-party │
    │ (Expected)  │ │ (Surprise)  │ │   Error     │
    └──────┬──────┘ └──────┬──────┘ └──────┬──────┘
           │               │               │
           ▼               ▼               ▼
    Return specific  Log + return    Log + return
    error message    generic error   generic error
           │               │               │
           ▼               ▼               ▼
    Status: 400-409  Status: 500     Status: 500/502


Operational Errors (Expected):
├── ValidationError (400)
│   └── "Email is required"
├── AuthenticationError (401)
│   └── "Invalid credentials"
├── AuthorizationError (403)
│   └── "Access denied"
├── NotFoundError (404)
│   └── "User not found"
└── ConflictError (409)
    └── "Email already exists"

Programming Errors (Bugs):
├── TypeError
├── ReferenceError
├── SyntaxError
└── [Return generic message]

External Errors:
├── MongoDB connection failed
├── Third-party API down
└── [Log + return generic]
```


## 🎯 Middleware Order Importance

```
┌────────────────────────────────────────┐
│  1. CORS                               │  ← Must be first
│  2. Body Parser                        │  ← Parse JSON
│  3. Request Logger                     │  ← Log all requests
│  4. Routes                             │
│     ├── Auth Middleware                │  ← Per-route auth
│     ├── Validation Middleware          │  ← Per-route validation
│     └── asyncHandler(Controller)       │  ← Catches errors
│  5. 404 Handler                        │  ← After all routes
│  6. Global Error Handler               │  ← Must be last!
└────────────────────────────────────────┘

⚠️  ERROR HANDLER MUST BE LAST!
    - Catches all errors from above
    - If placed before routes, won't catch route errors
```


## 📊 Logging Flow

```
Request Comes In
       ↓
logger.request('POST /api/clubs') 📥
       ↓
[Validation fails]
       ↓
logger.validation('Invalid input') ⚠️
       ↓
Error Handler
       ↓
logger.error('Validation error', { details }) ❌
       ↓
Write to Files:
├── logs/combined.log (All logs)
└── logs/error.log (Errors only)
       ↓
Send to Console (with colors)
```


## 🔍 Debugging Flow

```
Something went wrong?
       ↓
1. Check response status code
   ├── 400 → Validation issue
   ├── 401 → Auth issue
   ├── 403 → Permission issue
   ├── 404 → Not found
   └── 500 → Server error
       ↓
2. Read response.message
       ↓
3. Check response.errors array
       ↓
4. Check logs/combined.log
   ├── See request flow
   ├── See what succeeded
   └── See where it failed
       ↓
5. Check logs/error.log
   ├── See stack trace
   └── See error context
       ↓
6. Check server console
   └── Real-time colored logs
```


## ✅ Benefits Visualization

```
OLD WAY                          NEW WAY
────────                         ────────

try {                            asyncHandler(async (req, res) => {
  if (!req.body.name) {            // Validation automatic ✓
    return res.status(400)         // Error catching automatic ✓
      .json({ message: "..." });   logger.request('Creating');
  }                                const result = await DB.create();
  console.log('Creating');         logger.success('Created');
  const result = await DB.create();  res.json({ success: true });
  console.log('Created');          })
  res.json(result);
} catch (error) {
  console.error(error);
  res.status(500)
    .json({ message: "Failed" });
}

Lines: 12                        Lines: 6
Try-catch: Required              Try-catch: None
Validation: Manual               Validation: Middleware
Logging: console.log             Logging: Winston
Response format: Inconsistent    Response format: Consistent
Error handling: Per-route        Error handling: Global
```


## 🎓 Summary

```
┌──────────────────────────────────────────┐
│     REQUEST                              │
└───────────────┬──────────────────────────┘
                │
                ▼
┌──────────────────────────────────────────┐
│  Middleware Stack                        │
│  ├── CORS                                │
│  ├── Body Parser                         │
│  └── Request Logger                      │
└───────────────┬──────────────────────────┘
                │
                ▼
┌──────────────────────────────────────────┐
│  Per-Route Middleware                    │
│  ├── Authentication (verifyToken)        │
│  ├── Validation (validate)               │
│  └── Async Handler (asyncHandler)        │
└───────────────┬──────────────────────────┘
                │
                ▼
┌──────────────────────────────────────────┐
│  Controller                              │
│  ├── Logger methods                      │
│  ├── Business logic                      │
│  └── Throw custom errors                 │
└───────────────┬──────────────────────────┘
                │
          ┌─────┴─────┐
          │           │
      Success      Error
          │           │
          ▼           ▼
    ┌─────────┐  ┌───────────────┐
    │Response │  │ Error Handler │
    │200/201  │  │ 400/401/404   │
    └─────────┘  └───────────────┘
```

**Key Points:**
- ✅ Errors caught automatically
- ✅ Validation before controller
- ✅ Consistent error responses
- ✅ Professional logging
- ✅ Less code to write
- ✅ Easier to debug

**Remember:** Let the middleware do the heavy lifting! 🚀
