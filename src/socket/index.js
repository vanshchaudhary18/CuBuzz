/**
 * Socket.io setup for real-time features
 * 
 * Events emitted:
 * - 'newPost': When a new post is created
 * - 'newComment': When a comment is added to a post
 * - 'postLiked': When a post is liked/unliked
 * - 'newEvent': When a club creates a new event
 */

function initializeSocket(io) {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Join user to their personal room (for targeted notifications)
    socket.on('joinUserRoom', (userId) => {
      socket.join(`user:${userId}`);
      console.log(`User ${userId} joined their room`);
    });

    // Join post room (for real-time updates on specific post)
    socket.on('joinPost', (postId) => {
      socket.join(`post:${postId}`);
      console.log(`Socket ${socket.id} joined post:${postId}`);
    });

    // Leave post room
    socket.on('leavePost', (postId) => {
      socket.leave(`post:${postId}`);
      console.log(`Socket ${socket.id} left post:${postId}`);
    });

    // Join club room
    socket.on('joinClub', (clubId) => {
      socket.join(`club:${clubId}`);
      console.log(`Socket ${socket.id} joined club:${clubId}`);
    });

    // Leave club room
    socket.on('leaveClub', (clubId) => {
      socket.leave(`club:${clubId}`);
      console.log(`Socket ${socket.id} left club:${clubId}`);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  return io;
}

module.exports = { initializeSocket };
