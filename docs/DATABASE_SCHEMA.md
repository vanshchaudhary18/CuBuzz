# CuBuzz Database Schema Documentation

## Overview

CuBuzz uses MongoDB with Mongoose ODM. The database consists of 5 main collections optimized for a campus social platform.

---

## Collections

### 1. Users Collection

Stores user profiles and authentication information.

**Schema:**
```javascript
{
  _id: ObjectId,
  username: String (unique, required, 3-30 chars),
  email: String (unique, required, validated),
  passwordHash: String (required, excluded from JSON),
  bio: String (max 500 chars, optional),
  avatarUrl: String (optional),
  department: String (optional),
  interests: [String],
  role: String (enum: ['user', 'admin', 'moderator'], default: 'user'),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `{ email: 1 }` (unique)
- `{ username: 1 }` (unique)
- `{ department: 1 }`
- `{ interests: 1 }`

**Key Features:**
- Password hash is never returned in JSON responses
- Auto-updates `updatedAt` on save
- Optimized for department and interest-based queries

---

### 2. Posts Collection

Stores user-generated content with social features.

**Schema:**
```javascript
{
  _id: ObjectId,
  author: ObjectId (ref: 'User', required),
  contentText: String (required, max 5000 chars),
  imageUrl: String (optional),
  hashtags: [String] (lowercase),
  mentions: [ObjectId] (ref: 'User'),
  likesCount: Number (default: 0, min: 0),
  commentsCount: Number (default: 0, min: 0),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `{ author: 1, createdAt: -1 }`
- `{ hashtags: 1, createdAt: -1 }`
- `{ createdAt: -1 }`

**Virtual Populates:**
- `comments` (from Comment collection)
- `likes` (from Like collection)

**Key Features:**
- Denormalized counters for performance (likesCount, commentsCount)
- Supports hashtag-based discovery
- Supports @mentions
- Can include images

---

### 3. Clubs Collection

Stores campus clubs/organizations with members and events.

**Schema:**
```javascript
{
  _id: ObjectId,
  name: String (unique, required, max 100 chars),
  description: String (required, max 2000 chars),
  category: String (enum: ['academic', 'sports', 'arts', 'technology', 'social', 'cultural', 'other']),
  members: [{
    user: ObjectId (ref: 'User', required),
    role: String (enum: ['admin', 'moderator', 'member'], default: 'member'),
    joinedAt: Date
  }],
  events: [{
    title: String (required),
    description: String,
    date: Date,
    location: String
  }],
  avatarUrl: String (optional),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `{ name: 1 }` (unique)
- `{ category: 1 }`
- `{ 'members.user': 1 }`

**Key Features:**
- Embedded members with roles (admin, moderator, member)
- Embedded events array
- Category-based filtering

---

### 4. Comments Collection

Stores comments on posts.

**Schema:**
```javascript
{
  _id: ObjectId,
  post: ObjectId (ref: 'Post', required),
  author: ObjectId (ref: 'User', required),
  contentText: String (required, max 1000 chars),
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
- `{ post: 1, createdAt: -1 }`
- `{ author: 1 }`

**Key Features:**
- Automatically increments/decrements parent post's `commentsCount`
- Optimized for fetching comments by post (newest first)

---

### 5. Likes Collection

Stores likes on posts (prevents duplicates).

**Schema:**
```javascript
{
  _id: ObjectId,
  post: ObjectId (ref: 'Post', required),
  user: ObjectId (ref: 'User', required),
  createdAt: Date
}
```

**Indexes:**
- `{ post: 1, user: 1 }` (compound unique index)
- `{ user: 1, createdAt: -1 }`

**Key Features:**
- Compound unique index prevents duplicate likes
- Automatically increments/decrements parent post's `likesCount`
- Supports toggle functionality (like/unlike)

---

## Relationships

```
User
  |
  ├──> Posts (1:N) - author
  ├──> Comments (1:N) - author
  ├──> Likes (1:N) - user
  └──> Club Members (N:M via embedded array)

Post
  |
  ├──> Comments (1:N) - post
  ├──> Likes (1:N) - post
  └──> Mentions (N:M) - mentions[]

Club
  └──> Members (N:M via embedded array)
```

---

## Query Patterns & Performance

### Common Queries

1. **Feed Generation**
   - Get recent posts: `Post.find().sort({ createdAt: -1 })`
   - Get posts by department: Find users in dept → Get their posts
   - Get posts by interest: Find users with interest → Get their posts

2. **Discovery**
   - Posts by hashtag: `Post.find({ hashtags: tag })`
   - Clubs by category: `Club.find({ category })`
   - Users by interest: `User.find({ interests: interest })`

3. **Social Interactions**
   - Check if user liked post: `Like.findOne({ post, user })`
   - Get post comments: `Comment.find({ post }).sort({ createdAt: -1 })`
   - Get user's clubs: `Club.find({ 'members.user': userId })`

### Performance Optimizations

1. **Denormalized Counters**
   - `likesCount` and `commentsCount` on posts avoid expensive count queries
   - Updated atomically with `$inc` operator

2. **Strategic Indexes**
   - All common queries are covered by indexes
   - Compound indexes for multi-field queries
   - Descending index on `createdAt` for newest-first feeds

3. **Embedding vs Referencing**
   - Club members and events are embedded (small, frequently accessed together)
   - Comments and likes are separate (large volume, independent queries)

---

## Data Access Layer (DAL)

Each model has a dedicated DAL module with common operations:

### userDAL.js
- `createUser`, `findUserByEmail`, `findUserByUsername`, `findUserById`
- `updateUser`, `deleteUser`
- `getUsersByDepartment`, `getUsersByInterest`
- `searchUsers`

### postDAL.js
- `createPost`, `getPostById`, `updatePost`, `deletePost`
- `getPostsByAuthor`, `getPostsByHashtag`
- `getPostsByDepartment`, `getPostsByInterest`
- `getRecentPosts`
- Counter helpers: `incrementLikesCount`, `decrementLikesCount`, etc.

### clubDAL.js
- `createClub`, `getClubById`, `updateClub`, `deleteClub`
- `getAllClubs`, `getClubsByCategory`, `getClubsByMember`
- `addMemberToClub`, `removeMemberFromClub`, `updateMemberRole`
- `addEventToClub`, `removeEventFromClub`
- `searchClubs`

### commentDAL.js
- `createComment`, `getCommentById`, `updateComment`, `deleteComment`
- `getCommentsByPost`, `getCommentsByAuthor`
- `getCommentCount`

### likeDAL.js
- `createLike`, `deleteLike`, `toggleLike`
- `hasUserLikedPost`, `getLikesByPost`, `getLikesByUser`
- `getLikeCount`

---

## Example Queries

### Get feed for a user based on their department
```javascript
const userDept = user.department;
const posts = await postDAL.getPostsByDepartment(userDept, 20, 0);
```

### Get all posts with a specific hashtag
```javascript
const posts = await postDAL.getPostsByHashtag('ai', 50, 0);
```

### Check if user has liked a post
```javascript
const hasLiked = await likeDAL.hasUserLikedPost(postId, userId);
```

### Get all clubs a user is a member of
```javascript
const clubs = await clubDAL.getClubsByMember(userId);
```

### Get comments for a post
```javascript
const comments = await commentDAL.getCommentsByPost(postId, 50, 0);
```

---

## Testing

Tests use `mongodb-memory-server` for isolated, fast testing:
- Each test suite has its own in-memory MongoDB instance
- Database is cleared between tests
- No external MongoDB required for testing
- All tests are fully isolated

---

## Migration Notes

To switch from the old in-memory model to MongoDB:

1. ✅ Auth routes updated to use `userDAL`
2. ✅ Tests updated to use MongoDB memory server
3. ✅ All schemas have proper validation
4. ✅ Indexes defined for common queries

Future routes (posts, clubs, comments, likes) should use the DAL functions directly.
