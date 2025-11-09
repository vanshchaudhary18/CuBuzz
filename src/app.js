const express = require('express');
const cors = require('cors');
const { verifyToken } = require('./middleware/auth');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const logger = require('./utils/logger');

const app = express();

// Request logging middleware
app.use((req, res, next) => {
  logger.request(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });
  next();
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static('uploads'));

// Mock io for tests - will be replaced in production
let io = {
  emit: () => {},
  on: () => {},
  to: () => ({ emit: () => {} })
};

// Make io available to routes via req.io
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Import routes
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const clubRoutes = require('./routes/clubs');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
});

// Simple protected route for testing middleware
app.get('/api/protected', verifyToken, (req, res) => {
  res.json({ 
    success: true,
    message: 'Protected route', 
    user: req.user 
  });
});

// 404 handler (must be after all routes)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Function to initialize Socket.io (called from server.js in production)
function initSocketIO(socketIoInstance) {
  io = socketIoInstance;
  const { initializeSocket } = require('./socket');
  initializeSocket(io);
  return io;
}

module.exports = app;
module.exports.initSocketIO = initSocketIO;
