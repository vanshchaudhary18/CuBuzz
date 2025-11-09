# CuBuzz Frontend

Modern React frontend for CuBuzz campus social platform.

## Features

- 🔐 JWT Authentication with context API
- 🎨 Dark mode with localStorage persistence
- 📱 Responsive design with TailwindCSS
- ♾️ Infinite scroll feed
- 🔄 Real-time updates via Socket.io
- 📸 Image upload support
- 👥 Clubs and events management
- 💬 Comments and likes
- 🎯 Interest-based and department-based feeds

## Tech Stack

- **React 18** - UI library
- **React Router v6** - Routing
- **TailwindCSS** - Styling
- **Axios** - HTTP client
- **Socket.io-client** - Real-time communication
- **Vite** - Build tool
- **React Hot Toast** - Notifications
- **Lucide React** - Icons
- **date-fns** - Date formatting

## Getting Started

### Prerequisites

- Node.js 16+ installed
- Backend server running on `http://localhost:3000`

### Installation

1. Install dependencies:
```bash
cd client
npm install
```

2. Create `.env` file (optional):
```env
VITE_API_URL=http://localhost:3000
```

3. Start development server:
```bash
npm run dev
```

The app will run on `http://localhost:3001`

### Build for Production

```bash
npm run build
npm run preview
```

## Project Structure

```
client/
├── src/
│   ├── components/          # Reusable components
│   │   ├── Navbar.jsx
│   │   ├── PostCard.jsx
│   │   ├── CreatePostModal.jsx
│   │   ├── CommentsSection.jsx
│   │   └── ProtectedRoute.jsx
│   ├── contexts/            # React contexts
│   │   ├── AuthContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── SocketContext.jsx
│   ├── pages/              # Page components
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── FeedPage.jsx
│   │   ├── ClubListPage.jsx
│   │   ├── EventPage.jsx
│   │   └── ProfilePage.jsx
│   ├── services/           # API services
│   │   └── api.js
│   ├── App.jsx            # Main app component
│   ├── main.jsx           # Entry point
│   └── index.css          # Global styles
├── index.html
├── package.json
├── vite.config.js
└── tailwind.config.js
```

## Features Overview

### Authentication
- Login and registration with validation
- JWT token stored in localStorage
- Auto-redirect on token expiration
- Protected routes

### Feed
- Infinite scroll pagination
- Filter by Recent, Department, or Interests
- Real-time new post notifications
- Create post with image upload
- Like and comment on posts

### Clubs & Events
- Browse all clubs
- Join/leave clubs
- Create new clubs
- View and create events
- RSVP functionality

### Profile
- View and edit profile
- Avatar support
- Display interests and department
- User statistics

### Dark Mode
- Toggle between light and dark themes
- Persisted in localStorage
- System preference detection

### Real-time Updates
- New posts appear automatically
- Like counts update in real-time
- Comment counts update live
- Post deletion notifications

## API Integration

All API calls are handled through `src/services/api.js` with:
- Automatic JWT token injection
- Response/error interceptors
- Organized by domain (auth, posts, clubs, users, admin)

## Environment Variables

- `VITE_API_URL` - Backend API URL (default: http://localhost:3000)

## Development Tips

- Hot reload enabled with Vite
- React DevTools recommended
- Network tab to inspect API calls
- Console logs for Socket.io events

## Troubleshooting

**CORS errors:**
- Ensure backend CORS is configured for `http://localhost:3001`

**Socket.io not connecting:**
- Check backend Socket.io configuration
- Verify JWT token is valid
- Check browser console for errors

**Images not uploading:**
- Ensure backend multer middleware is configured
- Check file size limits
- Verify Content-Type in API request

## Contributing

1. Create feature branch
2. Make changes
3. Test thoroughly
4. Submit pull request

## License

MIT
