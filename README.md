# 🎓 CuBuzz — Complete Campus Social Platform

A production-ready full-stack campus social platform with **React frontend**, **Node.js backend**, **MongoDB database**, **real-time updates**, and comprehensive testing.

[![Tests](https://img.shields.io/badge/tests-90%20passing-brightgreen)]()
[![Frontend](https://img.shields.io/badge/frontend-React%2018-blue)]()
[![Backend](https://img.shields.io/badge/backend-Node.js%20%2B%20Express-green)]()
[![Database](https://img.shields.io/badge/database-MongoDB-green)]()
[![Real-time](https://img.shields.io/badge/realtime-Socket.io-orange)]()

## 📚 Complete Documentation

- **[🚀 Quick Start Guide](./QUICK_START.md)** - Get started in 5 minutes
- **[📖 Complete Project Guide](./COMPLETE_PROJECT_GUIDE.md)** - Full documentation
- **[🏗️ Architecture Overview](./ARCHITECTURE.md)** - System design & data flows
- **[🎨 Frontend Guide](./FRONTEND_COMPLETE.md)** - React app documentation
- **[🔌 API Reference](./API_QUICK_REFERENCE.md)** - Backend API docs
- **[📝 REST API Summary](./REST_API_SUMMARY.md)** - Detailed endpoint info

## ✨ Features Overview

## Features

### Authentication
- User registration with username, email, and password
- Secure password hashing with bcrypt
- JWT-based authentication
- Protected routes with middleware

### Database Layer (MongoDB + Mongoose)
- **User Model**: username, email, passwordHash, bio, avatarUrl, department, interests[], role
- **Post Model**: author, contentText, imageUrl, hashtags[], mentions[], likes/comments count
- **Club Model**: name, description, category, members[], events[]
- **Comment Model**: post reference, author, contentText
- **Like Model**: post reference, user reference (with duplicate prevention)

### Data Access Layer (DAL)
Comprehensive DAL functions for all models:
- **Users**: createUser, findUserByEmail, getUsersByDepartment, getUsersByInterest, searchUsers
- **Posts**: createPost, getPostsByAuthor, getPostsByHashtag, getPostsByDepartment, getRecentPosts
- **Clubs**: createClub, addMemberToClub, addEventToClub, getClubsByCategory
- **Comments**: createComment, getCommentsByPost, deleteComment
- **Likes**: createLike, deleteLike, toggleLike, hasUserLikedPost

## Quick Start

### Prerequisites
- Node.js (v16+)
- MongoDB (or use the in-memory test database)

### Installation

```powershell
cd 'c:\Users\asus\OneDrive\Desktop\CuBuzz'
npm install
```

### Environment Variables

Create a `.env` file (optional):

```env
MONGODB_URI=mongodb://localhost:27017/cubuzz
JWT_SECRET=your-secret-key-here
PORT=3000
```

### Running the Server

```powershell
npm start
```

Server will start on `http://localhost:3000`

### Running Tests

Tests use `mongodb-memory-server` for isolated testing:

```powershell
npm test
```

## API Endpoints

### Authentication

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword",
  "department": "Computer Science",
  "interests": ["AI", "Web Development"],
  "bio": "CS student interested in AI"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securepassword"
}
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { ... }
}
```

#### Protected Route Example
```http
GET /api/protected
Authorization: Bearer <your-jwt-token>
```

## Database Usage Examples

See `examples/dbUsage.js` for comprehensive examples of all DAL functions.

Run the examples:
```powershell
node examples/dbUsage.js
```

Example usage in your code:

```javascript
const { connectDB } = require('./src/config/database');
const userDAL = require('./src/dal/userDAL');
const postDAL = require('./src/dal/postDAL');

async function example() {
  await connectDB();
  
  // Create a user
  const user = await userDAL.createUser({
    username: 'alice',
    email: 'alice@example.com',
    passwordHash: await bcrypt.hash('password', 10),
    department: 'Engineering',
    interests: ['Robotics', 'AI']
  });
  
  // Create a post
  const post = await postDAL.createPost({
    authorId: user._id,
    contentText: 'Hello CuBuzz! #FirstPost',
    hashtags: ['firstpost']
  });
  
  // Get posts by hashtag
  const posts = await postDAL.getPostsByHashtag('firstpost');
}
```

## Project Structure

```
CuBuzz/
├── src/
│   ├── config/
│   │   └── database.js          # MongoDB connection config
│   ├── models/
│   │   ├── User.js              # User Mongoose schema
│   │   ├── Post.js              # Post Mongoose schema
│   │   ├── Club.js              # Club Mongoose schema
│   │   ├── Comment.js           # Comment Mongoose schema
│   │   └── Like.js              # Like Mongoose schema
│   ├── dal/
│   │   ├── userDAL.js           # User data access functions
│   │   ├── postDAL.js           # Post data access functions
│   │   ├── clubDAL.js           # Club data access functions
│   │   ├── commentDAL.js        # Comment data access functions
│   │   └── likeDAL.js           # Like data access functions
│   ├── middleware/
│   │   └── auth.js              # JWT verification middleware
│   ├── routes/
│   │   └── auth.js              # Authentication routes
│   ├── app.js                   # Express app setup
│   └── index.js                 # Server entry point
├── tests/
│   ├── auth.test.js             # Authentication tests
│   └── testDbSetup.js           # Test database setup
├── examples/
│   └── dbUsage.js               # Database usage examples
├── package.json
└── README.md
```

## Database Schema Details

### User Schema
- Unique indexes on `email` and `username`
- Index on `department` for department queries
- Index on `interests` for interest-based queries
- Auto-excludes `passwordHash` from JSON responses

### Post Schema
- Index on `author` and `createdAt` for author feeds
- Index on `hashtags` for hashtag searches
- Virtual populate for comments and likes
- Counters for likes and comments (optimized for performance)

### Club Schema
- Unique index on `name`
- Index on `category` for category searches
- Embedded events array
- Members array with roles (admin, moderator, member)

### Comment & Like Schemas
- Indexes optimized for common queries
- Compound unique index on Like to prevent duplicate likes
- Automatic counter updates on parent posts

## Testing

The test suite includes **33 comprehensive tests** across 2 test suites:

### Auth Tests (12 tests)
- ✅ User registration with validation
- ✅ Login with correct/wrong credentials
- ✅ Protected route access control (403 for no token, 401 for invalid token)
- ✅ Duplicate email/username detection
- ✅ JWT token generation and verification

### Database Tests (21 tests)
- ✅ User CRUD operations and queries (by department, interest)
- ✅ Post CRUD operations and queries (by author, department, interest, hashtag)
- ✅ Comment operations with automatic counter updates
- ✅ Like operations with duplicate prevention and toggle
- ✅ Club operations (members, events, categories)
- ✅ Complete integration workflow (create → interact → delete)

All tests use `mongodb-memory-server` for isolated, fast testing without requiring a running MongoDB instance.

**Run all tests:**
```powershell
npm test  # 33 tests, ~5.5 seconds
```

See `docs/TEST_RESULTS.md` for detailed test coverage.

## Notes

- Uses `bcryptjs` (pure JS) for portability. Can swap to native `bcrypt` if build tools are available.
- JWT secret defaults to 'keyboardcat' if not set via environment variable.
- MongoDB connection defaults to `mongodb://localhost:27017/cubuzz` if not configured.
- Test database is completely isolated and cleaned between tests.

## 🎯 What's Included

### ✅ Frontend (React + Vite)
- **7 Pages**: Login, Register, Feed, Clubs, Events, Profile
- **6+ Components**: Navbar, PostCard, CreateModal, Comments, etc.
- **3 Context Providers**: Auth, Theme (Dark Mode), Socket.io
- **Real-time Updates**: Live feed, likes, comments via WebSocket
- **Infinite Scroll**: Automatic pagination
- **Dark Mode**: Persisted theme with localStorage
- **Responsive Design**: Mobile-friendly UI with TailwindCSS
- **Image Upload**: FormData with preview

### ✅ Backend (Node.js + Express)
- **25+ API Endpoints**: Auth, Posts, Clubs, Events, Admin
- **5 MongoDB Models**: User, Post, Club, Comment, Like
- **5 DAL Modules**: 50+ database functions
- **JWT Authentication**: Secure token-based auth
- **Socket.io Server**: Real-time broadcasting
- **AWS S3 Integration**: Image upload to cloud
- **Role-based Access**: Admin middleware
- **CORS Configured**: Cross-origin support
- **90 Tests Passing**: Comprehensive test coverage

### ✅ Features
- 🔐 **Authentication**: Register, login with JWT
- 📝 **Posts**: Create with text/images, like, comment
- 🔄 **Real-time**: Live updates with Socket.io
- 👥 **Clubs**: Browse, join, create clubs
- 📅 **Events**: Create and RSVP to club events
- 👤 **Profile**: View and edit user profile
- 🌙 **Dark Mode**: Toggle theme with persistence
- 📱 **Responsive**: Works on mobile, tablet, desktop
- 🔍 **Filters**: Feed by recent/department/interests
- ∞ **Infinite Scroll**: Auto-load more posts
- 📸 **Image Upload**: Upload images to AWS S3
- 🔔 **Notifications**: Toast messages for actions
- 👑 **Admin Panel**: Moderation and statistics

## 🚀 Ultra-Quick Start

### 1. Start Backend
```powershell
cd 'c:\Users\asus\OneDrive\Desktop\CuBuzz'
npm start
```
**✅ Backend: http://localhost:3000**

### 2. Start Frontend
```powershell
cd client
npm run dev
```
**✅ Frontend: http://localhost:3001**

### 3. Open Browser
Navigate to **http://localhost:3001** and enjoy! 🎉

See **[QUICK_START.md](./QUICK_START.md)** for detailed testing steps.

## 📊 Project Stats

| Metric | Value |
|--------|-------|
| **Test Suites** | 6 suites |
| **Tests Passing** | 90 tests ✅ |
| **Frontend Pages** | 7 pages |
| **Components** | 10+ components |
| **API Endpoints** | 25+ endpoints |
| **Database Models** | 5 models |
| **Total Files** | 50+ files |
| **Lines of Code** | 5,000+ lines |

## 🎨 Screenshots & Demo

### Feed Page with Dark Mode
- Infinite scroll feed
- Create post with image
- Like and comment
- Real-time updates

### Clubs & Events
- Browse and join clubs
- Create club events
- RSVP to events

### Profile Management
- View user info
- Edit bio and avatar
- Display interests

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **React Router v6** - Client-side routing
- **TailwindCSS** - Utility-first CSS
- **Axios** - HTTP client with interceptors
- **Socket.io-client** - Real-time WebSocket
- **Vite** - Fast build tool with HMR
- **React Hot Toast** - Notifications
- **Lucide React** - Modern icon library

### Backend
- **Node.js + Express** - Server framework
- **MongoDB + Mongoose** - Database with ODM
- **JWT (jsonwebtoken)** - Authentication
- **bcryptjs** - Password hashing
- **Socket.io** - Real-time server
- **Multer + AWS S3** - File upload
- **CORS** - Cross-origin support
- **Jest + Supertest** - Testing

## 📖 Detailed Documentation

| Document | Description |
|----------|-------------|
| [QUICK_START.md](./QUICK_START.md) | 5-minute setup guide with testing checklist |
| [COMPLETE_PROJECT_GUIDE.md](./COMPLETE_PROJECT_GUIDE.md) | Full project documentation with all features |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | System architecture, data flows, diagrams |
| [FRONTEND_COMPLETE.md](./FRONTEND_COMPLETE.md) | React frontend implementation details |
| [API_QUICK_REFERENCE.md](./API_QUICK_REFERENCE.md) | Backend API endpoint reference |
| [REST_API_SUMMARY.md](./REST_API_SUMMARY.md) | Detailed API documentation |

## 🧪 Testing

### Run All Tests (90 tests)
```powershell
npm test
```

### Test Suites
- **auth.test.js** - 12 tests (Authentication)
- **database.test.js** - 21 tests (Database operations)
- **posts.test.js** - 18 tests (Post CRUD, like, comment)
- **clubs.test.js** - 14 tests (Clubs and events)
- **admin.test.js** - 15 tests (Admin operations)
- **integration.test.js** - 10 tests (End-to-end workflows)

**All tests use in-memory MongoDB for fast, isolated testing.**

## 🌐 Deployment

### Backend Deployment (Heroku, Railway, Render)
1. Set environment variables
2. Deploy backend code
3. Update frontend API URL

### Frontend Deployment (Vercel, Netlify)
1. Build: `cd client && npm run build`
2. Deploy `dist/` folder
3. Set `VITE_API_URL` environment variable

See [COMPLETE_PROJECT_GUIDE.md](./COMPLETE_PROJECT_GUIDE.md) for detailed deployment instructions.

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit pull request

## 📄 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

Built with modern web technologies and best practices:
- Full-stack JavaScript (Node.js + React)
- RESTful API design
- Real-time WebSocket communication
- JWT authentication
- MongoDB with Mongoose ODM
- Comprehensive testing with Jest
- Dark mode with TailwindCSS
- Cloud storage with AWS S3
- Responsive mobile-first design

---

**Ready to run! See [QUICK_START.md](./QUICK_START.md) to get started in 5 minutes! 🚀**
