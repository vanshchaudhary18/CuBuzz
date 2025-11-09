# CuBuzz - Complete Project Guide

## 🎉 Project Overview

**CuBuzz** is a complete full-stack campus social platform with:
- **Backend**: Node.js + Express + MongoDB + Socket.io
- **Frontend**: React + TailwindCSS + Vite
- **Features**: JWT auth, real-time updates, image uploads, clubs, events

---

## 📁 Project Structure

```
CuBuzz/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── contexts/       # React contexts (Auth, Theme, Socket)
│   │   ├── pages/          # Page components
│   │   ├── services/       # API integration
│   │   ├── App.jsx         # Main app
│   │   └── main.jsx        # Entry point
│   ├── package.json
│   └── vite.config.js
├── src/                    # Backend
│   ├── controllers/        # Business logic
│   ├── dal/               # Data Access Layer
│   ├── middleware/        # Auth, admin, upload
│   ├── models/            # MongoDB schemas
│   ├── routes/            # API routes
│   ├── socket/            # Socket.io handlers
│   ├── app.js             # Express app
│   └── server.js          # Server entry
├── tests/                 # Backend tests (90 tests)
├── package.json
└── README.md
```

---

## 🚀 Quick Start

### 1. Backend Setup

```bash
# Install dependencies
npm install

# Set environment variables
# Create .env file:
MONGODB_URI=mongodb://localhost:27017/cubuzz
JWT_SECRET=your-secret-key
PORT=3000
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1
AWS_BUCKET_NAME=your-bucket

# Start MongoDB
# Make sure MongoDB is running locally or update MONGODB_URI

# Run tests (optional)
npm test

# Start backend server
npm start
```

Backend runs on **http://localhost:3000**

### 2. Frontend Setup

```bash
# Navigate to client folder
cd client

# Install dependencies
npm install

# Create .env file (optional)
echo "VITE_API_URL=http://localhost:3000" > .env

# Start development server
npm run dev
```

Frontend runs on **http://localhost:3001**

---

## 🎨 Frontend Features

### 1. Authentication
- **Login Page** (`/login`)
  - Email + password authentication
  - JWT token storage
  - Auto-redirect to feed

- **Register Page** (`/register`)
  - Username, email, password
  - Department and interests selection
  - Optional bio
  - Auto-login after registration

### 2. Feed Page (`/feed`)
- **Infinite Scroll** - Load more posts automatically
- **Feed Filters**:
  - Recent posts (all)
  - Department-based feed
  - Interests-based feed
- **Create Post Modal**:
  - Text content
  - Image upload
  - Hashtags
  - Mentions
- **Post Card**:
  - Author info with avatar
  - Content with formatting
  - Hashtags and mentions display
  - Like/unlike button
  - Comment count and section
  - Delete button (owner/admin)
- **Real-time Updates**:
  - New posts appear automatically
  - Like counts update live
  - Comment counts update
  - Deletion notifications

### 3. Clubs Page (`/clubs`)
- Browse all clubs
- Filter "My Clubs"
- Join/Leave clubs
- Create new clubs
- View club members count
- Access club events

### 4. Events Page (`/clubs/:id/events`)
- View club details
- List upcoming events
- Create new events
- Event details:
  - Title, description
  - Date and time
  - Location
  - RSVP button
- Past events indicator

### 5. Profile Page (`/profile`)
- View mode:
  - Avatar display
  - Name, username, email
  - Department and interests
  - Bio
  - User stats (posts, likes, comments)
  - Admin badge
- Edit mode:
  - Update name
  - Change bio
  - Update avatar URL
  - Save/cancel buttons

### 6. Dark Mode
- Toggle button in navbar
- Persists in localStorage
- System preference detection
- Smooth transitions

### 7. Responsive Design
- Mobile-friendly navigation
- Responsive grid layouts
- Touch-friendly buttons
- Mobile menu

---

## 🔌 Backend API Endpoints

### Authentication
```
POST /api/auth/register    - Register new user
POST /api/auth/login       - Login user (returns JWT)
```

### Posts
```
GET    /api/posts/feed                    - Recent posts (paginated)
GET    /api/posts/feed/department         - Department feed
GET    /api/posts/feed/interests          - Interests feed
GET    /api/posts/:id                     - Single post
POST   /api/posts                         - Create post (with image)
PUT    /api/posts/:id                     - Update post
DELETE /api/posts/:id                     - Delete post
POST   /api/posts/:id/like                - Like/unlike post
POST   /api/posts/:id/comments            - Add comment
GET    /api/posts/:id/comments            - Get comments
```

### Clubs
```
GET    /api/clubs              - All clubs
GET    /api/clubs/my-clubs     - User's clubs
GET    /api/clubs/:id          - Single club
POST   /api/clubs              - Create club
POST   /api/clubs/:id/join     - Join club
POST   /api/clubs/:id/leave    - Leave club
POST   /api/clubs/:id/events   - Create event
GET    /api/clubs/:id/events   - Get events
```

### Admin
```
GET    /api/admin/stats        - Dashboard statistics
DELETE /api/admin/posts/:id    - Delete any post
DELETE /api/admin/users/:id    - Delete user
```

---

## 🔄 Real-time Events (Socket.io)

The frontend automatically receives and handles these events:

- **`newPost`** - New post created
- **`newComment`** - New comment added
- **`postLiked`** - Post like/unlike
- **`postDeleted`** - Post deleted

### How it works:

1. User logs in → Socket connection established
2. Backend emits events when actions occur
3. Frontend listens and updates UI automatically
4. No page refresh needed!

---

## 🎯 Key Features Explained

### 1. JWT Authentication Flow
```
1. User registers/logs in
2. Backend returns JWT token
3. Frontend stores token in localStorage
4. Token sent with every API request (Authorization header)
5. Backend validates token
6. If expired → auto-logout and redirect to login
```

### 2. Image Upload Flow
```
1. User selects image in CreatePostModal
2. FormData created with image file
3. POST to /api/posts with multipart/form-data
4. Backend multer middleware processes file
5. Uploaded to AWS S3
6. S3 URL saved in post.imageUrl
7. Image displayed in PostCard
```

### 3. Infinite Scroll Implementation
```
1. FeedPage loads first page (10 posts)
2. react-intersection-observer watches scroll position
3. When user scrolls to bottom → load next page
4. Append new posts to existing array
5. Continue until no more posts (hasMore = false)
```

### 4. Dark Mode Implementation
```
1. ThemeContext manages isDark state
2. State persisted in localStorage
3. Tailwind 'dark:' classes toggle styles
4. Document root class updated ('dark' added/removed)
5. All components respond to theme change
```

---

## 🧪 Testing

### Backend Tests (90 tests passing)

```bash
# Run all tests
npm test

# Run specific test suite
npm test -- auth.test.js
npm test -- posts.test.js
npm test -- integration.test.js

# Run with coverage
npm test -- --coverage
```

**Test Suites:**
- `auth.test.js` - 12 tests (registration, login, JWT)
- `database.test.js` - 21 tests (CRUD operations)
- `posts.test.js` - 18 tests (create, feed, like, comment)
- `clubs.test.js` - 14 tests (clubs and events)
- `admin.test.js` - 15 tests (admin operations)
- `integration.test.js` - 10 tests (end-to-end workflows)

---

## 📦 Dependencies

### Backend
- **express** - Web framework
- **mongoose** - MongoDB ODM
- **jsonwebtoken** - JWT authentication
- **bcryptjs** - Password hashing
- **socket.io** - Real-time communication
- **multer** - File upload
- **@aws-sdk/client-s3** - AWS S3 integration
- **cors** - Cross-origin requests
- **jest** + **supertest** - Testing

### Frontend
- **react** - UI library
- **react-router-dom** - Routing
- **axios** - HTTP client
- **socket.io-client** - Real-time client
- **tailwindcss** - Utility-first CSS
- **react-hot-toast** - Notifications
- **lucide-react** - Icons
- **date-fns** - Date formatting
- **react-intersection-observer** - Infinite scroll
- **vite** - Build tool

---

## 🔒 Security Features

1. **JWT Authentication** - Secure token-based auth
2. **Password Hashing** - bcrypt with salt rounds
3. **Protected Routes** - Middleware validation
4. **Role-Based Access** - Admin middleware
5. **CORS Configuration** - Controlled origins
6. **Input Validation** - Request validation
7. **Token Expiration** - 1 hour JWT lifetime
8. **Auto-logout** - On token expiry

---

## 🎨 UI Components

### Reusable Components
- **Navbar** - Fixed navigation with theme toggle
- **PostCard** - Display post with actions
- **CreatePostModal** - Create/upload post
- **CommentsSection** - Comments list + add form
- **ProtectedRoute** - Auth guard for routes

### Context Providers
- **AuthContext** - User state, login, logout
- **ThemeContext** - Dark mode management
- **SocketContext** - Real-time connection

---

## 🐛 Troubleshooting

### Backend won't start
- Check MongoDB is running
- Verify environment variables
- Check port 3000 is available

### Frontend can't connect
- Ensure backend is running on port 3000
- Check CORS configuration
- Verify proxy in vite.config.js

### Images won't upload
- Configure AWS credentials
- Check bucket permissions
- Verify multer middleware

### Socket.io not working
- Check JWT token is valid
- Verify Socket.io server config
- Check browser console for errors

### Dark mode not persisting
- Check localStorage permissions
- Verify ThemeContext implementation
- Clear browser cache

---

## 🚀 Deployment

### Backend (e.g., Heroku, Railway, Render)
```bash
# Set environment variables
MONGODB_URI=<production-mongodb-url>
JWT_SECRET=<strong-secret>
AWS_* variables

# Deploy
git push heroku main
```

### Frontend (e.g., Vercel, Netlify)
```bash
cd client
npm run build

# Deploy dist/ folder
# Set VITE_API_URL to production backend URL
```

---

## 📝 Next Steps / Enhancements

- [ ] Add user search functionality
- [ ] Implement direct messaging
- [ ] Add notifications panel
- [ ] Profile picture upload
- [ ] Email verification
- [ ] Password reset
- [ ] Post editing
- [ ] Comment replies
- [ ] Share posts
- [ ] Bookmark posts
- [ ] User following system
- [ ] Hashtag pages
- [ ] Trending topics
- [ ] Admin dashboard UI
- [ ] Analytics
- [ ] Push notifications

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open pull request

---

## 📄 License

MIT License - See LICENSE file

---

## 👏 Acknowledgments

Built with modern web technologies and best practices for a production-ready campus social platform.

**Happy Coding! 🎓✨**
