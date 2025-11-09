# Error Handling - Quick Test Guide

## 🧪 Manual Testing (Using cURL or Postman)

### Test 1: Validation Error (400)

**Invalid Email Format:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "A",
    "username": "ab",
    "email": "invalid-email",
    "password": "123"
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "name", "message": "Name must be at least 2 characters long" },
    { "field": "username", "message": "Username must be at least 3 characters long" },
    { "field": "email", "message": "Please provide a valid email address" },
    { "field": "password", "message": "Password must be at least 6 characters long" }
  ]
}
```

---

### Test 2: Missing Required Fields

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@test.com"
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "name", "message": "Name is required" },
    { "field": "username", "message": "Username is required" },
    { "field": "password", "message": "Password is required" }
  ]
}
```

---

### Test 3: Authentication Error (401)

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "nonexistent@test.com",
    "password": "wrongpassword"
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Invalid credentials"
}
```

---

### Test 4: Not Found Error (404)

```bash
curl http://localhost:3000/api/nonexistent/route
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Cannot GET /api/nonexistent/route"
}
```

---

### Test 5: Success Response

```bash
curl http://localhost:3000/api/health
```

**Expected Response:**
```json
{
  "success": true,
  "status": "ok",
  "timestamp": "2025-11-05T..."
}
```

---

### Test 6: Conflict Error (409) - Duplicate Registration

**Step 1: Register a user**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "username": "testuser123",
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Step 2: Try to register with same email**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Another User",
    "username": "different123",
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Email already in use"
}
```

---

### Test 7: Club Validation

**Step 1: Login first**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Copy the token from response, then:**

```bash
curl -X POST http://localhost:3000/api/clubs \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "name": "AB",
    "description": "Short",
    "category": "InvalidCategory"
  }'
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "name", "message": "Club name must be at least 3 characters long" },
    { "field": "description", "message": "Description must be at least 10 characters long" },
    { "field": "category", "message": "Category must be one of: academic, sports, arts, technology, social, cultural, other" }
  ]
}
```

---

## 📊 Check Logs

After running tests, check the log files:

### Error Log
```bash
cat logs/error.log
# Or on Windows:
type logs\error.log
```

### Combined Log
```bash
cat logs/combined.log
# Or on Windows:
type logs\combined.log
```

**You should see:**
- ⚠️ Validation warnings
- 📥 Request logs
- 🔐 Auth attempt logs
- ✅ Success logs

---

## 🎯 What to Look For

### 1. Consistent Response Format
All responses follow this pattern:
```json
{
  "success": true/false,
  "message": "Description",
  "data": { ... },      // Only on success
  "errors": [ ... ]     // Only on validation failure
}
```

### 2. Proper Status Codes
- 200/201: Success
- 400: Validation error
- 401: Authentication error
- 403: Authorization error
- 404: Not found
- 409: Conflict (duplicate)
- 500: Server error

### 3. Detailed Validation Errors
When validation fails, response includes:
- Field name
- Specific error message
- All validation errors (not just first)

### 4. Professional Logging
Console and file logs show:
- Timestamp
- Log level (info, warn, error)
- Context (userId, path, method)
- Structured data

---

## ✅ Success Indicators

If error handling is working correctly, you'll see:

1. **No stack traces in responses** (production mode)
2. **Validation errors caught before DB operations**
3. **Consistent JSON format across all endpoints**
4. **Detailed logs in logs/ directory**
5. **Proper HTTP status codes**
6. **User-friendly error messages**

---

## 🔍 Debugging

If something doesn't work:

1. **Check server console** for colored logs
2. **Check logs/error.log** for error details
3. **Check logs/combined.log** for request flow
4. **Verify route has asyncHandler wrapper**
5. **Verify validation middleware is applied**

---

## 📚 Next Steps

1. Test all endpoints manually with cURL/Postman
2. Check log files to see structured logging
3. Try to trigger different error types
4. Migrate remaining routes to new pattern
5. Update frontend to handle new response format

---

## 🎉 Summary

✅ **Global error middleware** catches all errors  
✅ **Validation** prevents bad data from reaching DB  
✅ **Custom errors** make code readable  
✅ **Winston logger** provides professional logging  
✅ **Consistent responses** make frontend easier  
✅ **Less boilerplate** in routes and controllers  

**The error handling system is ready!** 🚀
