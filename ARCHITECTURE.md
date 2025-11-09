# 🏗️ CuBuzz Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT BROWSER                          │
│                     http://localhost:3001                       │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ HTTP/WebSocket
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                      REACT FRONTEND (Vite)                      │
│─────────────────────────────────────────────────────────────────│
│  📱 Pages                │  🧩 Components    │  🔧 Services      │
│  • LoginPage             │  • Navbar         │  • api.js         │
│  • RegisterPage          │  • PostCard       │  • axios          │
│  • FeedPage              │  • CreateModal    │  • interceptors   │
│  • ClubListPage          │  • Comments       │                   │
│  • EventPage             │  • Protected      │  🌐 Contexts      │
│  • ProfilePage           │                   │  • AuthContext    │
│                          │  🎨 Styling       │  • ThemeContext   │
│  📡 Real-time            │  • TailwindCSS    │  • SocketContext  │
│  • Socket.io client      │  • Dark mode      │                   │
│  • Live updates          │  • Responsive     │                   │
└─────────────────────────────────────────────────────────────────┘
                                │
                  ┌─────────────┴─────────────┐
                  │                           │
            HTTP Requests              WebSocket Connection
            (REST API)                 (Socket.io)
                  │                           │
                  ▼                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                   NODE.JS BACKEND (Express)                     │
│                     http://localhost:3000                       │
│─────────────────────────────────────────────────────────────────│
│  🛣️ Routes              │  🎮 Controllers   │  🔐 Middleware    │
│  • /api/auth            │  • postController │  • auth.js        │
│  • /api/posts           │  • clubController │  • checkAdmin.js  │
│  • /api/clubs           │  • adminControl   │  • upload.js      │
│  • /api/admin           │                   │                   │
│                         │  💾 Data Access   │  📡 Socket.io     │
│  🗄️ Models              │  • userDAL.js     │  • Real-time      │
│  • User                 │  • postDAL.js     │  • Events         │
│  • Post                 │  • clubDAL.js     │  • Broadcasting   │
│  • Club                 │  • commentDAL.js  │                   │
│  • Comment              │  • likeDAL.js     │                   │
│  • Like                 │                   │                   │
└─────────────────────────────────────────────────────────────────┘
                  │                           │
        ┌─────────┴──────────┐       ┌───────┴────────┐
        │                    │       │                │
        ▼                    ▼       ▼                ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│   MongoDB    │   │   AWS S3     │   │  Socket.io   │
│   Database   │   │   Storage    │   │  Connection  │
│─────────────-│   │──────────────│   │──────────────│
│ • Users      │   │ • Images     │   │ • Real-time  │
│ • Posts      │   │ • Avatars    │   │ • Events     │
│ • Clubs      │   │ • Files      │   │ • Broadcast  │
│ • Comments   │   │              │   │              │
│ • Likes      │   │              │   │              │
└──────────────┘   └──────────────┘   └──────────────┘
```

---

## Data Flow Diagrams

### 1. User Registration & Login Flow

```
┌─────────┐     Register/Login     ┌─────────┐
│ Client  │ ───────────────────────>│ Backend │
│ (React) │                         │(Express)│
└─────────┘                         └─────────┘
     │                                   │
     │                                   │ Hash password
     │                                   │ (bcrypt)
     │                                   ▼
     │                              ┌─────────┐
     │                              │ MongoDB │
     │                              │  Save   │
     │                              └─────────┘
     │                                   │
     │      JWT Token + User Object      │
     │<──────────────────────────────────│
     │
     │ Store in localStorage:
     │ • token
     │ • user object
     │
     │ Redirect to /feed
     ▼
```

### 2. Create Post Flow

```
┌─────────┐   CreatePostModal    ┌─────────┐
│  User   │ ─────────────────────>│  React  │
└─────────┘   • Content           └─────────┘
              • Image (optional)        │
              • Hashtags                │ FormData
              • Mentions                │ + JWT token
                                        ▼
                                   ┌─────────┐
                                   │ Backend │
                                   │  POST   │
                                   │/api/posts
                                   └─────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    │                   │                   │
                    ▼                   ▼                   ▼
               ┌─────────┐         ┌─────────┐       ┌─────────┐
               │ Multer  │         │ MongoDB │       │Socket.io│
               │ Process │         │  Save   │       │Broadcast│
               │  Image  │         │  Post   │       │ newPost │
               └─────────┘         └─────────┘       └─────────┘
                    │                   │                   │
                    │                   │                   │
                    ▼                   │                   │
               ┌─────────┐              │                   │
               │  AWS S3 │              │                   │
               │ Upload  │              │                   │
               │  Image  │              │                   │
               └─────────┘              │                   │
                    │                   │                   │
                    │ URL               │                   │
                    └──────────────────>│                   │
                                        │                   │
                     Post Object + imageUrl                 │
                    ┌───────────────────┘                   │
                    │                                       │
                    ▼                                       ▼
               ┌─────────┐                            ┌─────────┐
               │ Response│                            │All Clients
               │to Client│                            │ Update  │
               └─────────┘                            │  Feed   │
                                                      └─────────┘
```

### 3. Real-time Like/Comment Flow

```
User A                      Backend                    User B
  │                            │                         │
  │ Click ❤️ Like              │                         │
  │───────────────────────────>│                         │
  │                            │                         │
  │                            │ Update MongoDB          │
  │                            │ • Increment likesCount  │
  │                            │ • Add user to likes[]   │
  │                            │                         │
  │                            │ Socket.io broadcast     │
  │                            │ emit('postLiked')       │
  │                            │─────────────────────────>│
  │                            │                         │
  │ Update UI                  │                  Update UI
  │ • likesCount++             │               • likesCount++
  │ • Heart filled             │               • Real-time!
  │<───────────────────────────│                         │
  │                                                      │
  │                                               User sees
  │                                               update
  │                                               instantly!
```

### 4. Infinite Scroll Flow

```
User scrolls down
     │
     ▼
Intersection Observer
triggers (bottom reached)
     │
     ▼
FeedPage component
     │
     │ page++
     │
     ▼
API Request
GET /api/posts/feed?page=2&limit=10
     │
     ▼
Backend queries MongoDB
• skip: (page-1) * limit
• limit: 10
     │
     ▼
Return 10 posts
     │
     ▼
Frontend appends posts
setPosts([...posts, ...newPosts])
     │
     ▼
User sees more posts!
```

---

## Component Hierarchy

```
App
├── AuthProvider
│   └── ThemeProvider
│       └── SocketProvider
│           ├── Router
│           │   ├── Navbar
│           │   └── Routes
│           │       ├── LoginPage
│           │       ├── RegisterPage
│           │       ├── ProtectedRoute
│           │       │   ├── FeedPage
│           │       │   │   ├── CreatePostModal
│           │       │   │   └── PostCard
│           │       │   │       └── CommentsSection
│           │       │   ├── ClubListPage
│           │       │   │   └── CreateClubModal
│           │       │   ├── EventPage
│           │       │   │   └── CreateEventModal
│           │       │   └── ProfilePage
│           └── Toaster (notifications)
```

---

## Authentication Flow

```
┌──────────────────────────────────────────────────────────────┐
│                    Authentication Flow                       │
└──────────────────────────────────────────────────────────────┘

User Action              Frontend                    Backend
───────────────────────────────────────────────────────────────

1. Login
   │
   │ Enter email        AuthContext
   │ & password         login()
   │                         │
   │                    POST /api/auth/login
   │                         │─────────────────>
   │                         │                  Verify password
   │                         │                  (bcrypt.compare)
   │                         │                       │
   │                         │    JWT Token          │
   │                         │<─────────────────────│
   │                         │                  Generate JWT
   │                    Store in localStorage   (jwt.sign)
   │                    • token                      │
   │                    • user object                │
   │                         │                       │
   │                    Redirect to /feed            │
   │                         │                       │
   ▼                         ▼                       ▼

2. Protected Request

   User visits          ProtectedRoute
   /feed                checks token
   │                         │
   │                    Token exists?
   │                    ├── Yes ──> Render page
   │                    │           │
   │                    │      Axios interceptor
   │                    │      adds header:
   │                    │      Authorization: Bearer <token>
   │                    │           │
   │                    │      API Request
   │                    │           │─────────────>
   │                    │           │         auth middleware
   │                    │           │         verifies JWT
   │                    │           │              │
   │                    │           │         Valid?
   │                    │           │         ├── Yes ──> Process
   │                    │           │         │           │
   │                    │      Response              Response
   │                    │           │<─────────────────────│
   │                    │           │                      │
   │                    └── No ──> Redirect to /login     │
   │                                                       │
   ▼                                                       ▼

3. Token Expiry

   Token expires        Axios interceptor
   (1 hour)             catches 401 error
   │                         │
   │                    Remove token & user
   │                    from localStorage
   │                         │
   │                    Redirect to /login
   │                         │
   │                    Show "Session expired"
   │                         │
   ▼                         ▼
```

---

## Database Schema Relationships

```
┌─────────────────┐
│      User       │
├─────────────────┤
│ _id             │◄────┐
│ username        │     │
│ email           │     │ author
│ passwordHash    │     │
│ department      │     │
│ interests[]     │     │
│ role            │     │
└─────────────────┘     │
                        │
        ┌───────────────┴───────────────┐
        │                               │
┌─────────────────┐           ┌─────────────────┐
│      Post       │           │      Club       │
├─────────────────┤           ├─────────────────┤
│ _id             │           │ _id             │
│ author     ─────┼───────────┤ admin      ─────┼─────┐
│ content         │           │ name            │     │
│ imageUrl        │           │ description     │     │
│ hashtags[]      │           │ members[]  ─────┼─────┘
│ mentions[]      │           │ events[]        │
│ likesCount      │           └─────────────────┘
│ commentsCount   │
└─────────────────┘
        │
        │ postId
        │
    ┌───┴───┐
    │       │
┌─────────────────┐   ┌─────────────────┐
│    Comment      │   │      Like       │
├─────────────────┤   ├─────────────────┤
│ _id             │   │ _id             │
│ postId     ─────┼─┐ │ postId     ─────┼─┐
│ author     ─────┼─┤ │ userId     ─────┼─┤
│ text            │ │ └─────────────────┘ │
│ createdAt       │ │                     │
└─────────────────┘ │                     │
                    │                     │
                    └─────────────────────┘
                    References User._id
```

---

## File Structure Tree

```
CuBuzz/
├── 📁 client/                      # Frontend React App
│   ├── 📁 src/
│   │   ├── 📁 components/
│   │   │   ├── CommentsSection.jsx
│   │   │   ├── CreatePostModal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── PostCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── 📁 contexts/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── SocketContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── 📁 pages/
│   │   │   ├── ClubListPage.jsx
│   │   │   ├── EventPage.jsx
│   │   │   ├── FeedPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── 📁 services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── 📁 src/                         # Backend Node.js App
│   ├── 📁 controllers/
│   │   ├── adminController.js
│   │   ├── clubController.js
│   │   └── postController.js
│   ├── 📁 dal/
│   │   ├── clubDAL.js
│   │   ├── commentDAL.js
│   │   ├── likeDAL.js
│   │   ├── postDAL.js
│   │   └── userDAL.js
│   ├── 📁 middleware/
│   │   ├── auth.js
│   │   ├── checkAdmin.js
│   │   └── upload.js
│   ├── 📁 models/
│   │   ├── clubModel.js
│   │   ├── commentModel.js
│   │   ├── likeModel.js
│   │   ├── postModel.js
│   │   └── userModel.js
│   ├── 📁 routes/
│   │   ├── admin.js
│   │   ├── auth.js
│   │   ├── clubs.js
│   │   └── posts.js
│   ├── 📁 socket/
│   │   └── index.js
│   ├── app.js
│   └── server.js
│
├── 📁 tests/                       # Test Files
│   ├── admin.test.js
│   ├── auth.test.js
│   ├── clubs.test.js
│   ├── database.test.js
│   ├── integration.test.js
│   ├── posts.test.js
│   └── testDbSetup.js
│
├── 📁 config/
│   └── database.js
│
├── 📄 Documentation/
│   ├── API_QUICK_REFERENCE.md
│   ├── COMPLETE_PROJECT_GUIDE.md
│   ├── FRONTEND_COMPLETE.md
│   ├── QUICK_START.md
│   ├── REST_API_SUMMARY.md
│   └── ARCHITECTURE.md (this file)
│
├── package.json
├── .env
└── README.md
```

---

## Technology Stack Details

### Frontend Stack
```
React 18.2.0
├── React Router 6.20.0          (Routing)
├── Axios 1.6.2                  (HTTP Client)
├── Socket.io-client 4.6.0       (Real-time)
├── TailwindCSS 3.3.6            (Styling)
├── Vite 5.0.8                   (Build Tool)
├── React Hot Toast 2.4.1        (Notifications)
├── Lucide React 0.294.0         (Icons)
├── date-fns 2.30.0              (Date formatting)
└── react-intersection-observer  (Infinite scroll)
```

### Backend Stack
```
Node.js + Express 4.18.2
├── MongoDB + Mongoose 8.0.0     (Database)
├── JWT (jsonwebtoken 9.0.0)     (Authentication)
├── bcryptjs 2.4.3               (Password hashing)
├── Socket.io 4.6.0              (Real-time)
├── Multer 1.4.5                 (File upload)
├── AWS SDK 3.400.0              (S3 storage)
├── CORS 2.8.5                   (Cross-origin)
├── Jest 29.6.1                  (Testing)
└── Supertest 6.3.3              (API testing)
```

---

## Security Architecture

```
┌────────────────────────────────────────────────────────────┐
│                     Security Layers                        │
└────────────────────────────────────────────────────────────┘

Layer 1: Frontend
─────────────────
• JWT token stored in localStorage
• Axios interceptors add token to requests
• Protected routes check authentication
• Auto-logout on token expiry

Layer 2: Network
────────────────
• HTTPS in production
• CORS configured for allowed origins
• Rate limiting (optional)

Layer 3: Backend
────────────────
• Auth middleware validates JWT
• Token expiration check (1 hour)
• Role-based access (admin middleware)
• Input validation

Layer 4: Database
─────────────────
• Password hashing with bcrypt (10 rounds)
• Mongoose schema validation
• Unique indexes on email/username
• No sensitive data in responses

Layer 5: File Storage
─────────────────────
• AWS S3 with IAM roles
• Pre-signed URLs for uploads
• File type validation
• Size limits enforced
```

---

## API Request/Response Flow

```
Client Request Example:
POST /api/posts
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
Content-Type: application/json

{
  "content": "Hello CuBuzz!",
  "hashtags": ["campus", "life"]
}

           ↓

Express Middleware Chain:
1. CORS middleware          → Check origin
2. JSON body parser         → Parse request body
3. Auth middleware          → Verify JWT token
4. Socket.io middleware     → Attach socket instance
5. Route handler            → /api/posts endpoint

           ↓

Controller (postController.js):
1. Extract user from req.user (set by auth middleware)
2. Validate input data
3. Call DAL function (createPost)

           ↓

DAL (postDAL.js):
1. Create Post document
2. Save to MongoDB
3. Return post object

           ↓

Controller continues:
1. Emit Socket.io event (newPost)
2. Return response

           ↓

Response to Client:
HTTP 201 Created
{
  "_id": "65a1b2c3d4e5f6...",
  "author": { ... },
  "content": "Hello CuBuzz!",
  "hashtags": ["campus", "life"],
  "likesCount": 0,
  "commentsCount": 0,
  "createdAt": "2025-11-05T..."
}

           ↓

Socket.io Broadcast:
All connected clients receive:
event: "newPost"
data: { post object }

           ↓

Frontend Updates:
• setPosts([newPost, ...posts])
• Toast notification appears
• Feed updates automatically
```

---

## Performance Optimizations

### Frontend
- **Code Splitting**: React.lazy for routes
- **Memoization**: useMemo, useCallback
- **Virtualization**: Intersection Observer for infinite scroll
- **Image Optimization**: Lazy loading images
- **Caching**: Axios response caching (optional)

### Backend
- **Database Indexing**: email, username, author fields
- **Pagination**: Limit queries to 10 results
- **Lean Queries**: mongoose .lean() for read-only
- **Connection Pooling**: MongoDB connection pool
- **Compression**: gzip middleware (optional)

### Real-time
- **Socket.io Rooms**: Broadcast to specific rooms
- **Event Throttling**: Debounce rapid events
- **Reconnection**: Auto-reconnect on disconnect

---

This architecture supports:
- ✅ Horizontal scaling
- ✅ Real-time communication
- ✅ Secure authentication
- ✅ Efficient data flow
- ✅ Production-ready deployment

**Built with modern best practices! 🚀**
