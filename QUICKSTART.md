# CuBuzz Quick Start Guide

Get CuBuzz up and running in 5 minutes!

---

## Prerequisites

- **Node.js** v16 or higher ([Download](https://nodejs.org/))
- **MongoDB** (optional for testing, required for development)
  - [Download MongoDB Community](https://www.mongodb.com/try/download/community)
  - OR use [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free tier)

---

## Step 1: Install Dependencies

Open PowerShell and run:

```powershell
cd 'c:\Users\asus\OneDrive\Desktop\CuBuzz'
npm install
```

This installs:
- express, mongoose, bcryptjs, jsonwebtoken
- jest, supertest, mongodb-memory-server (for testing)

---

## Step 2: Run Tests

Verify everything works (no MongoDB required for tests):

```powershell
npm test
```

You should see:
```
✓ 12 tests passing
✓ Test Suites: 1 passed
```

---

## Step 3: Configure Environment (Optional)

Create a `.env` file from the example:

```powershell
cp .env.example .env
```

Edit `.env` with your settings:
```env
MONGODB_URI=mongodb://localhost:27017/cubuzz
JWT_SECRET=your-secure-secret-key-here
PORT=3000
```

**Note:** If you skip this step, defaults will be used.

---

## Step 4: Start MongoDB

### Option A: Local MongoDB

If you installed MongoDB locally:

```powershell
# Start MongoDB service (Windows)
net start MongoDB

# OR if using mongod directly
mongod --dbpath C:\data\db
```

### Option B: MongoDB Atlas (Cloud)

1. Create free account at https://www.mongodb.com/cloud/atlas
2. Create a cluster (free M0 tier)
3. Get connection string
4. Update `MONGODB_URI` in `.env`

### Option C: Skip for Now

You can run the database examples later. Tests don't need MongoDB!

---

## Step 5: Start the Server

```powershell
npm start
```

You should see:
```
MongoDB connected successfully
Server running on port 3000
```

---

## Step 6: Test the API

### Using PowerShell (Invoke-WebRequest)

**Health Check:**
```powershell
(Invoke-WebRequest http://localhost:3000/api/health).Content
```

**Register:**
```powershell
$body = @{
    username = "testuser"
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

Invoke-WebRequest -Uri http://localhost:3000/api/auth/register `
  -Method POST `
  -Body $body `
  -ContentType "application/json"
```

**Login:**
```powershell
$body = @{
    email = "test@example.com"
    password = "password123"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri http://localhost:3000/api/auth/login `
  -Method POST `
  -Body $body `
  -ContentType "application/json"

$response.Content
# Save the token from the response
```

### Using cURL (if installed)

**Register:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'
```

**Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Using a REST Client

Install a REST client like:
- **Thunder Client** (VS Code extension)
- **Postman** (Desktop app)
- **Insomnia** (Desktop app)

Then import the endpoints from `docs/API_REFERENCE.md`

---

## Step 7: Run Database Examples

See all DAL functions in action:

```powershell
node examples/dbUsage.js
```

This will:
- Create sample users
- Create posts with hashtags
- Add comments and likes
- Create clubs with events
- Demonstrate all query patterns

**Note:** Requires MongoDB to be running!

---

## Troubleshooting

### "Cannot find module 'express'"
**Solution:** Run `npm install`

### "MongoServerError: connect ECONNREFUSED"
**Solution:** Start MongoDB or update `MONGODB_URI` to point to your MongoDB instance

### "Port 3000 is already in use"
**Solution:** Change `PORT` in `.env` or kill the process using port 3000:
```powershell
# Find process using port 3000
netstat -ano | findstr :3000
# Kill it (replace PID with the actual process ID)
taskkill /PID <PID> /F
```

### Tests fail with timeout
**Solution:** Increase Jest timeout (already set to 30s in package.json)

### "Duplicate index warning" in tests
**Solution:** This is a known Mongoose warning and doesn't affect functionality. Can be fixed by removing redundant index declarations.

---

## What to Do Next

1. ✅ **Explore the API** - Try all endpoints in `docs/API_REFERENCE.md`
2. ✅ **Read the Docs** - Check `README.md` and `docs/` folder
3. ✅ **Run Examples** - Explore `examples/dbUsage.js`
4. ✅ **Add New Routes** - Use the DAL functions to build post/club/comment endpoints
5. ✅ **Customize** - Add your own features!

---

## File Structure Overview

```
CuBuzz/
├── src/
│   ├── config/database.js      # MongoDB setup
│   ├── models/                 # 5 Mongoose schemas
│   ├── dal/                    # 50+ data access functions
│   ├── middleware/auth.js      # JWT verification
│   ├── routes/auth.js          # Auth endpoints
│   └── app.js                  # Express app
├── tests/                      # 12 passing tests
├── examples/dbUsage.js         # DAL usage examples
├── docs/                       # Full documentation
└── package.json                # Dependencies & scripts
```

---

## Useful Commands

```powershell
# Install dependencies
npm install

# Run tests
npm test

# Start server
npm start

# Run examples (requires MongoDB)
node examples/dbUsage.js

# Check for errors (if ESLint added)
npm run lint
```

---

## Default Configuration

If you don't create a `.env` file, these defaults are used:

- **MongoDB URI:** `mongodb://localhost:27017/cubuzz`
- **JWT Secret:** `keyboardcat` (⚠️ change in production!)
- **Port:** `3000`
- **Node Environment:** `development`

---

## Getting Help

1. **API Questions?** → Check `docs/API_REFERENCE.md`
2. **Database Questions?** → Check `docs/DATABASE_SCHEMA.md`
3. **Usage Examples?** → Run `examples/dbUsage.js`
4. **Setup Issues?** → See Troubleshooting section above

---

## Success Checklist

- ✅ Dependencies installed (`npm install`)
- ✅ Tests passing (`npm test`)
- ✅ MongoDB running (for server)
- ✅ Server starts (`npm start`)
- ✅ Can register a user
- ✅ Can login and get JWT token
- ✅ Can access protected route with token

---

**You're all set! 🎉**

Start building your campus social platform features using the 50+ DAL functions provided!
