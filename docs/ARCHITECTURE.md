# CuBuzz Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                            CLIENT LAYER                             │
│  (Web Browser, Mobile App, Postman, etc.)                          │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  │ HTTP/HTTPS
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         EXPRESS SERVER (Node.js)                    │
│                           Port 3000 (default)                       │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          MIDDLEWARE LAYER                           │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ Body Parser  │  │ JWT Verify   │  │ Error Handle │            │
│  │ (express)    │  │ (auth.js)    │  │ (future)     │            │
│  └──────────────┘  └──────────────┘  └──────────────┘            │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          ROUTES LAYER                               │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │ Auth Routes  │  │ Post Routes  │  │ Club Routes  │            │
│  │ (auth.js)    │  │ (future)     │  │ (future)     │            │
│  │              │  │              │  │              │            │
│  │ • Register   │  │ • Create     │  │ • Create     │            │
│  │ • Login      │  │ • Read       │  │ • Join       │            │
│  └──────────────┘  │ • Update     │  │ • Leave      │            │
│                    │ • Delete     │  │ • Events     │            │
│                    │ • Like       │  └──────────────┘            │
│                    │ • Comment    │                               │
│                    └──────────────┘                               │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    DATA ACCESS LAYER (DAL)                          │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │  userDAL.js  │  │  postDAL.js  │  │  clubDAL.js  │            │
│  │              │  │              │  │              │            │
│  │ 9 functions  │  │ 14 functions │  │ 13 functions │            │
│  └──────────────┘  └──────────────┘  └──────────────┘            │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐                               │
│  │commentDAL.js │  │  likeDAL.js  │                               │
│  │              │  │              │                               │
│  │ 7 functions  │  │ 7 functions  │                               │
│  └──────────────┘  └──────────────┘                               │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      MONGOOSE ODM LAYER                             │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │  User Model  │  │  Post Model  │  │  Club Model  │            │
│  │              │  │              │  │              │            │
│  │ • Schema     │  │ • Schema     │  │ • Schema     │            │
│  │ • Validation │  │ • Validation │  │ • Validation │            │
│  │ • Indexes    │  │ • Indexes    │  │ • Indexes    │            │
│  │ • Methods    │  │ • Virtuals   │  │ • Embedded   │            │
│  └──────────────┘  └──────────────┘  └──────────────┘            │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐                               │
│  │Comment Model │  │  Like Model  │                               │
│  │              │  │              │                               │
│  │ • Schema     │  │ • Schema     │                               │
│  │ • Indexes    │  │ • Unique     │                               │
│  └──────────────┘  └──────────────┘                               │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      MONGODB DATABASE                               │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐            │
│  │    users     │  │    posts     │  │    clubs     │            │
│  │  collection  │  │  collection  │  │  collection  │            │
│  └──────────────┘  └──────────────┘  └──────────────┘            │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐                               │
│  │   comments   │  │    likes     │                               │
│  │  collection  │  │  collection  │                               │
│  └──────────────┘  └──────────────┘                               │
│                                                                     │
│  Indexes, Relationships, Constraints                               │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Authentication Flow

```
┌─────────┐                                      ┌─────────┐
│ Client  │                                      │ Server  │
└────┬────┘                                      └────┬────┘
     │                                                │
     │ 1. POST /api/auth/register                    │
     │    { username, email, password }              │
     ├──────────────────────────────────────────────>│
     │                                                │
     │                                                │ Hash password (bcrypt)
     │                                                │ Save to DB (userDAL)
     │                                                │
     │ <200> User created (no password in response)  │
     │<───────────────────────────────────────────────┤
     │                                                │
     │ 2. POST /api/auth/login                       │
     │    { email, password }                        │
     ├──────────────────────────────────────────────>│
     │                                                │
     │                                                │ Find user by email
     │                                                │ Compare passwords
     │                                                │ Generate JWT token
     │                                                │
     │ <200> { token, user }                         │
     │<───────────────────────────────────────────────┤
     │                                                │
     │ Store token in client                         │
     │                                                │
     │ 3. GET /api/protected                         │
     │    Authorization: Bearer <token>              │
     ├──────────────────────────────────────────────>│
     │                                                │
     │                                                │ Verify token (JWT)
     │                                                │ Decode payload
     │                                                │ Attach to req.user
     │                                                │
     │ <200> Protected data + user info              │
     │<───────────────────────────────────────────────┤
     │                                                │
```

---

## Database Query Flow (Example: Get Posts by Hashtag)

```
┌─────────┐                                          ┌─────────┐
│ Client  │                                          │ Server  │
└────┬────┘                                          └────┬────┘
     │                                                    │
     │ GET /api/posts?hashtag=ai                         │
     ├──────────────────────────────────────────────────>│
     │                                                    │
     │                                                    ▼
     │                                          ┌─────────────────┐
     │                                          │  POST ROUTE     │
     │                                          │  (future)       │
     │                                          └────────┬────────┘
     │                                                    │
     │                                                    ▼
     │                                          ┌─────────────────┐
     │                                          │   postDAL.js    │
     │                                          │                 │
     │                                          │ getPostsByHashtag│
     │                                          └────────┬────────┘
     │                                                    │
     │                                                    ▼
     │                                          ┌─────────────────┐
     │                                          │  Post Model     │
     │                                          │  (Mongoose)     │
     │                                          │                 │
     │                                          │ .find()         │
     │                                          │ .populate()     │
     │                                          │ .sort()         │
     │                                          └────────┬────────┘
     │                                                    │
     │                                                    ▼
     │                                          ┌─────────────────┐
     │                                          │    MongoDB      │
     │                                          │                 │
     │                                          │ Index scan on   │
     │                                          │ {hashtags: 1}   │
     │                                          └────────┬────────┘
     │                                                    │
     │ <200> [{ post1 }, { post2 }, ...]                │
     │<───────────────────────────────────────────────────┤
     │                                                    │
```

---

## Layer Responsibilities

### 1. Routes Layer (routes/)
**Responsibilities:**
- HTTP request/response handling
- Input validation (body, params, query)
- Call appropriate DAL functions
- Error handling and status codes
- Response formatting

**What it DOESN'T do:**
- Direct database queries
- Business logic
- Data transformations

### 2. Data Access Layer (dal/)
**Responsibilities:**
- Database operations (CRUD)
- Query construction
- Data transformations
- Pagination logic
- Populate references
- Transaction management (future)

**What it DOESN'T do:**
- HTTP handling
- Authentication
- Response formatting

### 3. Models Layer (models/)
**Responsibilities:**
- Schema definition
- Validation rules
- Indexes
- Virtual fields
- Instance methods
- Static methods
- Pre/post hooks

**What it DOESN'T do:**
- Query logic (that's DAL)
- Route handling

### 4. Middleware Layer (middleware/)
**Responsibilities:**
- JWT verification
- Request logging (future)
- Rate limiting (future)
- Error handling (future)

---

## Key Design Patterns

### 1. Separation of Concerns
- Each layer has a single responsibility
- Routes don't touch Mongoose directly
- Models don't handle HTTP

### 2. Dependency Injection
```javascript
// Routes depend on DAL
const userDAL = require('../dal/userDAL');

// DAL depends on Models
const User = require('../models/User');
```

### 3. Promise-based Flow
```javascript
// All async operations use async/await
async function createPost({ authorId, contentText }) {
  const post = new Post({ author: authorId, contentText });
  return await post.save();
}
```

### 4. Error Boundaries
```javascript
// Try-catch in routes
try {
  const user = await userDAL.createUser(data);
  return res.status(201).json(user);
} catch (error) {
  return res.status(500).json({ message: 'Error', error: error.message });
}
```

---

## Testing Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      TEST SUITE (Jest)                      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   MongoDB Memory Server                     │
│  (In-memory MongoDB instance created for each test run)    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Supertest (HTTP Testing)                 │
│  Makes HTTP requests to the Express app without server     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Express App (app.js)                     │
│  Processes requests through routes, middleware, DAL         │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Test Database (In-memory)                  │
│  Isolated, cleared between tests, no side effects           │
└─────────────────────────────────────────────────────────────┘

Test Lifecycle:
1. beforeAll() → Setup MongoDB Memory Server, Connect
2. beforeEach() → Clear all collections
3. test() → Run test with isolated data
4. afterAll() → Disconnect, Stop memory server
```

---

## Security Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                          │
└─────────────────────────────────────────────────────────────┘

1. TRANSPORT LAYER
   ├─ HTTPS (production)
   └─ Prevent MITM attacks

2. AUTHENTICATION LAYER
   ├─ Password hashing (bcrypt, 10 rounds)
   ├─ JWT tokens (1 hour expiry)
   └─ Bearer token in Authorization header

3. AUTHORIZATION LAYER
   ├─ JWT verification middleware
   ├─ Role-based access (user, admin, moderator)
   └─ Resource ownership checks (future)

4. INPUT VALIDATION
   ├─ Mongoose schema validation
   ├─ Required field checks
   ├─ Type validation
   └─ Length limits

5. DATABASE SECURITY
   ├─ Parameterized queries (Mongoose)
   ├─ No SQL injection risk
   ├─ Unique constraints
   └─ Index-backed queries

6. OUTPUT SANITIZATION
   ├─ Password hash excluded from responses
   ├─ Sensitive fields filtered
   └─ toJSON() methods on models
```

---

## Scalability Considerations

### Current Architecture Supports:

1. **Horizontal Scaling**
   - Stateless server (JWT in client)
   - Can run multiple instances behind load balancer
   - MongoDB supports sharding

2. **Database Optimization**
   - All common queries use indexes
   - Denormalized counters (likes, comments)
   - Compound indexes for multi-field queries

3. **Future Enhancements**
   - Redis for session caching
   - CDN for static assets
   - Message queue for async tasks
   - Read replicas for MongoDB
   - Elasticsearch for search

---

## File Organization Best Practices

```
✅ DO:
- Group by feature/domain (models, dal, routes)
- One file per model/DAL/route
- Barrel exports (index.js in each folder)
- Consistent naming (userDAL.js, User.js)

❌ DON'T:
- Mix concerns in single file
- Direct Mongoose queries in routes
- Hardcode secrets in code
- Skip error handling
```

---

This architecture provides:
- ✅ Clear separation of concerns
- ✅ Easy to test
- ✅ Easy to extend
- ✅ Scalable
- ✅ Maintainable
- ✅ Secure by default
