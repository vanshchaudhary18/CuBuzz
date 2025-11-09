# CuBuzz API Reference

## Base URL
```
http://localhost:3000/api
```

---

## Authentication Endpoints

### Register New User

**POST** `/auth/register`

Creates a new user account with hashed password.

**Request Body:**
```json
{
  "username": "john_doe",
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword123",
  "bio": "Computer Science student",
  "department": "Computer Science",
  "interests": ["AI", "Web Development"],
  "avatarUrl": "https://example.com/avatar.jpg"
}
```

**Required Fields:** `username`, `email`, `password`

**Response (201 Created):**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "username": "john_doe",
  "name": "John Doe",
  "email": "john@example.com",
  "bio": "Computer Science student",
  "department": "Computer Science",
  "interests": ["AI", "Web Development"],
  "avatarUrl": "https://example.com/avatar.jpg",
  "role": "user",
  "createdAt": "2025-11-05T12:00:00.000Z",
  "updatedAt": "2025-11-05T12:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request` - Missing required fields
- `409 Conflict` - Email or username already in use

---

### Login

**POST** `/auth/login`

Authenticates user and returns JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjYyN...",
  "user": {
    "_id": "507f1f77bcf86cd799439011",
    "username": "john_doe",
    "email": "john@example.com",
    "role": "user",
    ...
  }
}
```

**Token Payload:**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "role": "user",
  "iat": 1699200000,
  "exp": 1699203600
}
```

**Error Responses:**
- `400 Bad Request` - Missing email or password
- `401 Unauthorized` - Invalid credentials

---

## Protected Routes

All protected routes require a JWT token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

### Test Protected Route

**GET** `/protected`

Simple endpoint to test authentication middleware.

**Headers:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "message": "Protected route",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "role": "user",
    "iat": 1699200000,
    "exp": 1699203600
  }
}
```

**Error Responses:**
- `403 Forbidden` - No token provided or malformed token
- `401 Unauthorized` - Invalid or expired token

---

## Health Check

### Server Status

**GET** `/health`

Check if the server is running.

**Response (200 OK):**
```json
{
  "status": "ok",
  "timestamp": "2025-11-05T12:00:00.000Z"
}
```

---

## Error Response Format

All errors follow this format:

```json
{
  "message": "Error description",
  "error": "Detailed error message (only in development)"
}
```

### Common HTTP Status Codes

- `200 OK` - Successful request
- `201 Created` - Resource successfully created
- `400 Bad Request` - Invalid input or missing required fields
- `401 Unauthorized` - Invalid or expired token
- `403 Forbidden` - No token provided or insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource already exists (duplicate)
- `500 Internal Server Error` - Server error

---

## Authentication Flow

### Registration & Login Flow

```
┌─────────┐
│ Client  │
└────┬────┘
     │
     │ 1. POST /api/auth/register
     ├──────────────────────────────> ┌─────────┐
     │                                 │ Server  │
     │ <200> User created              └────┬────┘
     │ <──────────────────────────────      │
     │                                       │ Hash password
     │                                       │ Save to DB
     │                                       │
     │ 2. POST /api/auth/login              │
     ├──────────────────────────────>       │
     │                                       │ Verify password
     │ <200> { token, user }                 │ Generate JWT
     │ <──────────────────────────────       │
     │                                       │
     │ Store token in client                 │
     │ (localStorage/sessionStorage)         │
     │                                       │
     │ 3. GET /api/protected               │
     │    Authorization: Bearer <token>      │
     ├──────────────────────────────>       │
     │                                       │ Verify JWT
     │ <200> Protected data                  │ Decode payload
     │ <──────────────────────────────       │
     │                                       │
```

---

## Using the API

### JavaScript/Node.js Example

```javascript
// Register
const registerResponse = await fetch('http://localhost:3000/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    username: 'john_doe',
    email: 'john@example.com',
    password: 'securepassword'
  })
});
const user = await registerResponse.json();

// Login
const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'john@example.com',
    password: 'securepassword'
  })
});
const { token } = await loginResponse.json();

// Access protected route
const protectedResponse = await fetch('http://localhost:3000/api/protected', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const data = await protectedResponse.json();
```

### cURL Examples

**Register:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john_doe",
    "email": "john@example.com",
    "password": "securepassword"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "securepassword"
  }'
```

**Protected Route:**
```bash
curl http://localhost:3000/api/protected \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## Rate Limiting

Currently not implemented. Consider adding in production:
- Login: 5 attempts per 15 minutes per IP
- Registration: 3 accounts per hour per IP
- API calls: 100 requests per 15 minutes per user

---

## Security Best Practices

1. **Passwords:**
   - Minimum 8 characters recommended
   - Hashed with bcrypt (10 rounds)
   - Never stored or transmitted in plain text

2. **JWT Tokens:**
   - Expire after 1 hour
   - Use strong secret in production (set JWT_SECRET env var)
   - Transmitted via Authorization header only
   - Should not be stored in cookies (XSS risk)

3. **HTTPS:**
   - Use HTTPS in production
   - Tokens should never be sent over unencrypted connections

4. **CORS:**
   - Configure allowed origins in production
   - Not configured by default (accepts all origins in dev)

---

## Future Endpoints (To Be Implemented)

### Posts
- `GET /posts` - Get recent posts (feed)
- `GET /posts/:id` - Get specific post
- `POST /posts` - Create new post
- `PUT /posts/:id` - Update post
- `DELETE /posts/:id` - Delete post
- `GET /posts/hashtag/:tag` - Get posts by hashtag
- `GET /posts/user/:userId` - Get user's posts

### Comments
- `GET /posts/:postId/comments` - Get comments for post
- `POST /posts/:postId/comments` - Add comment
- `PUT /comments/:id` - Update comment
- `DELETE /comments/:id` - Delete comment

### Likes
- `POST /posts/:postId/like` - Like/unlike post (toggle)
- `GET /posts/:postId/likes` - Get users who liked post

### Clubs
- `GET /clubs` - Get all clubs
- `GET /clubs/:id` - Get club details
- `POST /clubs` - Create club
- `PUT /clubs/:id` - Update club
- `DELETE /clubs/:id` - Delete club
- `POST /clubs/:id/join` - Join club
- `POST /clubs/:id/leave` - Leave club
- `POST /clubs/:id/events` - Add event

### Users
- `GET /users/:id` - Get user profile
- `PUT /users/:id` - Update user profile
- `GET /users/:id/posts` - Get user's posts
- `GET /users/search?q=query` - Search users

---

## Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/cubuzz
JWT_SECRET=your-secret-key-here
PORT=3000
NODE_ENV=development
```

See `.env.example` for more details.
