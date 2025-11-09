# CuBuzz API Quick Reference

## Base URL
```
http://localhost:3000/api
```

## Authentication
All protected endpoints require JWT token in header:
```
Authorization: Bearer <your_jwt_token>
```

---

## 🔐 Auth Endpoints

### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@cubuzz.edu",
  "password": "securePass123",
  "department": "Computer Science",
  "interests": ["Programming", "AI"]
}

Response: 201 Created
{
  "message": "User registered successfully",
  "userId": "64abc123...",
  "token": "eyJhbGci..."
}
```

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@cubuzz.edu",
  "password": "securePass123"
}

Response: 200 OK
{
  "token": "eyJhbGci...",
  "user": {
    "id": "64abc123...",
    "username": "john_doe",
    "email": "john@cubuzz.edu",
    "role": "user"
  }
}
```

---

## 📱 Post Endpoints

### Get Feed
```http
GET /posts?filter=recent&limit=20&skip=0
Authorization: Bearer <token>

Query Parameters:
- filter: "recent" | "department" | "interests"
- limit: number (default: 20)
- skip: number (default: 0)

Response: 200 OK
{
  "posts": [
    {
      "_id": "64abc...",
      "author": {
        "_id": "64xyz...",
        "username": "john_doe",
        "avatarUrl": "..."
      },
      "contentText": "Hello CuBuzz!",
      "imageUrl": "https://...",
      "hashtags": ["welcome"],
      "mentions": [],
      "likesCount": 5,
      "commentsCount": 2,
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "count": 1,
  "filter": "recent"
}
```

### Create Post
```http
POST /posts
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Data:
- contentText: "Your post content here"
- hashtags[]: "tag1"
- hashtags[]: "tag2"
- mentions[]: "userId1"
- image: <file>

Response: 201 Created
{
  "_id": "64abc...",
  "author": { ... },
  "contentText": "Your post content here",
  "imageUrl": "https://s3.../image.jpg",
  "hashtags": ["tag1", "tag2"],
  "likesCount": 0,
  "commentsCount": 0,
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### Get Single Post
```http
GET /posts/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "_id": "64abc...",
  "author": { ... },
  "contentText": "...",
  ...
}
```

### Update Post
```http
PUT /posts/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "contentText": "Updated content",
  "hashtags": ["updated"]
}

Response: 200 OK
{
  "_id": "64abc...",
  "contentText": "Updated content",
  ...
}
```

### Delete Post
```http
DELETE /posts/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Post deleted successfully"
}
```

### Add Comment
```http
POST /posts/:id/comments
Authorization: Bearer <token>
Content-Type: application/json

{
  "contentText": "Great post!"
}

Response: 201 Created
{
  "_id": "64comment...",
  "post": "64abc...",
  "author": {
    "_id": "64xyz...",
    "username": "john_doe"
  },
  "contentText": "Great post!",
  "createdAt": "2024-01-15T10:35:00.000Z"
}
```

### Get Comments
```http
GET /posts/:id/comments?limit=50&skip=0
Authorization: Bearer <token>

Response: 200 OK
{
  "comments": [
    {
      "_id": "64comment...",
      "author": { ... },
      "contentText": "Great post!",
      "createdAt": "..."
    }
  ],
  "count": 1
}
```

### Toggle Like
```http
POST /posts/:id/like
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Post liked",
  "liked": true,
  "likesCount": 6
}
```

---

## 🎓 Club Endpoints

### Get All Clubs
```http
GET /clubs?category=technology&limit=50&skip=0
Authorization: Bearer <token>

Response: 200 OK
{
  "clubs": [
    {
      "_id": "64club...",
      "name": "AI Club",
      "description": "For AI enthusiasts",
      "category": "technology",
      "members": [
        {
          "user": "64user...",
          "role": "admin",
          "joinedAt": "..."
        }
      ],
      "events": [],
      "avatarUrl": "...",
      "createdAt": "..."
    }
  ],
  "count": 1
}
```

### Create Club
```http
POST /clubs
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "AI Club",
  "description": "For AI enthusiasts",
  "category": "technology"
}

Response: 201 Created
{
  "_id": "64club...",
  "name": "AI Club",
  "members": [
    {
      "user": {
        "_id": "64xyz...",
        "username": "john_doe"
      },
      "role": "admin",
      "joinedAt": "..."
    }
  ],
  ...
}
```

### Get Single Club
```http
GET /clubs/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "_id": "64club...",
  "name": "AI Club",
  "members": [ ... ],
  "events": [ ... ],
  ...
}
```

### Join Club
```http
POST /clubs/:id/join
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Successfully joined club",
  "club": { ... }
}
```

### Leave Club
```http
POST /clubs/:id/leave
Authorization: Bearer <token>

Response: 200 OK
{
  "message": "Successfully left club",
  "club": { ... }
}
```

### Create Club Event
```http
POST /clubs/:id/events
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "AI Workshop",
  "description": "Introduction to Machine Learning",
  "date": "2024-02-01T14:00:00.000Z",
  "location": "Room 101"
}

Response: 201 Created
{
  "message": "Event created successfully",
  "club": {
    "_id": "64club...",
    "events": [
      {
        "title": "AI Workshop",
        "description": "Introduction to Machine Learning",
        "date": "2024-02-01T14:00:00.000Z",
        "location": "Room 101"
      }
    ],
    ...
  }
}
```

### Get My Clubs
```http
GET /clubs/my?limit=50&skip=0
Authorization: Bearer <token>

Response: 200 OK
{
  "clubs": [ ... ],
  "count": 3
}
```

---

## 👑 Admin Endpoints
**Requires admin role**

### Get Dashboard Stats
```http
GET /admin/stats
Authorization: Bearer <admin_token>

Response: 200 OK
{
  "stats": {
    "totalUsers": 150,
    "totalPosts": 340,
    "totalClubs": 25,
    "totalComments": 890
  }
}
```

### Get All Users
```http
GET /admin/users?search=john&limit=100&skip=0
Authorization: Bearer <admin_token>

Response: 200 OK
{
  "users": [
    {
      "_id": "64user...",
      "username": "john_doe",
      "email": "john@cubuzz.edu",
      "department": "Computer Science",
      "role": "user",
      "createdAt": "..."
    }
  ],
  "count": 1
}
```

### Delete User
```http
DELETE /admin/users/:id
Authorization: Bearer <admin_token>

Response: 200 OK
{
  "message": "User deleted successfully by admin"
}
```

### Get All Posts
```http
GET /admin/posts?limit=100&skip=0
Authorization: Bearer <admin_token>

Response: 200 OK
{
  "posts": [ ... ],
  "count": 50
}
```

### Delete Post (Admin)
```http
DELETE /admin/posts/:id
Authorization: Bearer <admin_token>

Response: 200 OK
{
  "message": "Post deleted successfully by admin"
}
```

### Delete Club (Admin)
```http
DELETE /admin/clubs/:id
Authorization: Bearer <admin_token>

Response: 200 OK
{
  "message": "Club deleted successfully by admin"
}
```

---

## 📡 Socket.io Events

### Client → Server

#### Join User Room
```javascript
socket.emit('joinUserRoom', userId);
```

#### Join Post Room
```javascript
socket.emit('joinPost', postId);
```

#### Leave Post Room
```javascript
socket.emit('leavePost', postId);
```

#### Join Club Room
```javascript
socket.emit('joinClub', clubId);
```

#### Leave Club Room
```javascript
socket.emit('leaveClub', clubId);
```

### Server → Client

#### New Post Created
```javascript
socket.on('newPost', (data) => {
  // data.post contains the full post object
});
```

#### New Comment Added
```javascript
socket.on('newComment', (data) => {
  // data.postId - the post that was commented on
  // data.comment - the full comment object
});
```

#### Post Liked/Unliked
```javascript
socket.on('postLiked', (data) => {
  // data.postId - the post that was liked
  // data.userId - user who liked
  // data.liked - true/false
  // data.likesCount - updated count
});
```

#### New Event Created
```javascript
socket.on('newEvent', (data) => {
  // data.clubId - the club
  // data.event - the event details
});
```

---

## ❌ Error Responses

### 400 Bad Request
```json
{
  "message": "Content text is required"
}
```

### 401 Unauthorized
```json
{
  "message": "Invalid credentials"
}
```

### 403 Forbidden
```json
{
  "message": "No token provided"
}
```

or

```json
{
  "message": "Admin access required"
}
```

### 404 Not Found
```json
{
  "message": "Post not found"
}
```

### 409 Conflict
```json
{
  "message": "Email already in use"
}
```

### 500 Internal Server Error
```json
{
  "message": "Internal server error",
  "error": "Error details (dev mode only)"
}
```

---

## 📦 Data Models

### User
```typescript
{
  _id: ObjectId,
  username: string,
  email: string,
  passwordHash: string,
  bio?: string,
  avatarUrl?: string,
  department?: string,
  interests?: string[],
  role: 'user' | 'admin' | 'moderator',
  createdAt: Date,
  updatedAt: Date
}
```

### Post
```typescript
{
  _id: ObjectId,
  author: ObjectId (ref: User),
  contentText: string,
  imageUrl?: string,
  hashtags: string[],
  mentions: ObjectId[],
  likesCount: number,
  commentsCount: number,
  createdAt: Date,
  updatedAt: Date
}
```

### Club
```typescript
{
  _id: ObjectId,
  name: string,
  description: string,
  category: 'academic' | 'sports' | 'arts' | 'technology' | 'social' | 'cultural' | 'other',
  members: [
    {
      user: ObjectId (ref: User),
      role: 'admin' | 'moderator' | 'member',
      joinedAt: Date
    }
  ],
  events: [
    {
      title: string,
      description?: string,
      date: Date,
      location?: string
    }
  ],
  avatarUrl?: string,
  createdAt: Date,
  updatedAt: Date
}
```

### Comment
```typescript
{
  _id: ObjectId,
  post: ObjectId (ref: Post),
  author: ObjectId (ref: User),
  contentText: string,
  createdAt: Date,
  updatedAt: Date
}
```

### Like
```typescript
{
  _id: ObjectId,
  post: ObjectId (ref: Post),
  user: ObjectId (ref: User),
  createdAt: Date
}
```

---

## 🔧 Rate Limits & Constraints

- Maximum file upload size: **5MB**
- Allowed image formats: **JPEG, JPG, PNG, GIF, WEBP**
- Default pagination limit: **20-50 items**
- Username: 3-30 characters
- Club name: max 100 characters
- Post content: max 5000 characters
- Comment content: max 2000 characters

---

## 🚀 Quick Start Example

```javascript
// 1. Register
const registerResponse = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'john_doe',
    email: 'john@cubuzz.edu',
    password: 'securePass123'
  })
});
const { token } = await registerResponse.json();

// 2. Create a post
const formData = new FormData();
formData.append('contentText', 'Hello CuBuzz!');
formData.append('hashtags', 'welcome');

const postResponse = await fetch('http://localhost:3000/api/posts', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: formData
});
const post = await postResponse.json();

// 3. Get feed
const feedResponse = await fetch('http://localhost:3000/api/posts', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const { posts } = await feedResponse.json();
```
