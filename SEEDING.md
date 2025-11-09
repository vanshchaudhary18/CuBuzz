# CuBuzz Data Seeding

This directory contains scripts for seeding the CuBuzz database with test data.

## 📦 Scripts

### `seedData.js`
Seeds the database with fake data for development and testing.

**What it creates:**
- 10 random users with realistic names, emails, and profiles
- 15 posts with random content about tech, coding, and CU events
- **Images for posts** (60% chance) - selected based on hashtags using Unsplash images
- Real likes (0-8 per post) from random users
- Real comments (0-5 per post) from random users
- 2 clubs: "AI Innovators" and "Cyber Shield"

**Image Selection:**
Posts have a 60% chance of including an image. Images are selected from Unsplash based on the first hashtag:
- `#coding` → Code editor/programming images
- `#hacking` → Cybersecurity/matrix-style images
- `#AI` → Artificial intelligence/neural network images
- `#programming` → Developer workspace images
- `#cybersecurity` → Security/lock images
- `#tech` → Technology/gadget images
- `#CUevents` → Campus/event images
- `#innovation` → Futuristic/tech innovation images

**Note:** The seeder creates actual `Like` and `Comment` documents, not fake counts. Each post's `likesCount` and `commentsCount` are calculated from real database records.

**Usage:**
```bash
# Seed database (keeps existing data)
npm run seed

# Seed database and clear existing data first
npm run seed:clear
```

### `testSeedData.js`
Tests the seeded data by:
- Verifying users, posts, and clubs in MongoDB
- Testing API login with a seeded user
- Fetching feed and clubs via API
- Verifying all posts have valid authors

**Usage:**
```bash
npm run test-seed
```

## 🔒 Safety Features

### Production Protection
The seeder will **NOT run in production mode** to prevent accidental data loss.

If `NODE_ENV=production`, the script will exit with an error:
```
❌ ERROR: Cannot run seed script in production mode!
```

### Development Mode Only
The seeder only runs when:
- `NODE_ENV=development` (explicitly set)
- `NODE_ENV` is not set (defaults to development)

## 📝 Default Credentials

All seeded users have the same password for easy testing:
- **Password:** `Password123!`

Example seeded users:
- `burdette.grimes37@gmail.com`
- `grover.schaden56@gmail.com`
- (Check MongoDB for full list)

## 🗄️ Database Connection

The seeder uses the same database configuration as the main application:
- Config: `src/config/database.js`
- Connection string: `MONGODB_URI` from `.env` or defaults to `mongodb://localhost:27017/cubuzz`

## ⚙️ Configuration

Edit the constants in `seedData.js` to change seeding behavior:

```javascript
const NUM_USERS = 10;   // Number of users to create
const NUM_POSTS = 15;   // Number of posts to create
const NUM_CLUBS = 2;    // Number of clubs to create
```

Customize data arrays:
```javascript
const DEPARTMENTS = ['CSE', 'AIML', 'CyberSec', 'ECE', ...];
const INTERESTS = ['hacking', 'programming', 'AI', 'sports', ...];
const HASHTAGS = ['#coding', '#hacking', '#CUevents', ...];
```

## 🧹 Clearing Data

To start fresh, use the clear option:
```bash
npm run seed:clear
```

This will:
1. Delete all existing data
2. Create fresh seeded data

**⚠️ Warning:** This will delete ALL data in the database!

## 📊 Verification

After seeding, verify the data:

### Via MongoDB Shell
```bash
mongosh cubuzz --eval "db.users.countDocuments()"
mongosh cubuzz --eval "db.posts.countDocuments()"
mongosh cubuzz --eval "db.clubs.find({}, {name: 1}).toArray()"
```

### Via Test Script
```bash
npm run test-seed
```

This will perform comprehensive tests and show a summary:
- ✅ Total users, posts, clubs created
- ✅ API login working
- ✅ Feed API working
- ✅ Clubs API working
- ✅ All posts have valid authors

## 🚀 Quick Start

1. **Start MongoDB:**
   ```bash
   # MongoDB should be running on localhost:27017
   ```

2. **Seed the database:**
   ```bash
   npm run seed
   ```

3. **Verify seeded data:**
   ```bash
   npm run test-seed
   ```

4. **Start the application:**
   ```bash
   npm start
   ```

5. **Login with seeded user:**
   - Email: `burdette.grimes37@gmail.com`
   - Password: `Password123!`

## 📚 Dependencies

Required packages:
- `@faker-js/faker` - Generate fake data
- `bcryptjs` - Hash passwords
- `dotenv` - Load environment variables
- `mongoose` - MongoDB ODM
- `axios` - HTTP client (for testing)

## 🐛 Troubleshooting

### "Module not found" errors
```bash
npm install @faker-js/faker dotenv axios --save-dev
```

### "Cannot run in production mode"
Ensure you're running in development:
```bash
# Windows PowerShell
$env:NODE_ENV='development'
npm run seed

# Or use the npm script (already sets NODE_ENV)
npm run seed
```

### Duplicate key errors for clubs
Club names include random numbers to avoid conflicts. If you still get errors, use `seed:clear` to start fresh.

### Database connection fails
Check:
- MongoDB is running
- `MONGODB_URI` in `.env` is correct
- Database name matches (default: `cubuzz`)

## 📄 License

Part of the CuBuzz project. See main project README for license information.
