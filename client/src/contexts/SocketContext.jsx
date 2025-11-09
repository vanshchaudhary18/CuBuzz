import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { token, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    // Create socket connection
    const newSocket = io(SOCKET_URL, {
      auth: {
        token
      },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
      setConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, token]);

  // Event listeners
  const onNewPost = (callback) => {
    if (socket) {
      socket.on('newPost', callback);
      return () => socket.off('newPost', callback);
    }
  };

  const onNewComment = (callback) => {
    if (socket) {
      socket.on('newComment', callback);
      return () => socket.off('newComment', callback);
    }
  };

  const onPostLiked = (callback) => {
    if (socket) {
      socket.on('postLiked', callback);
      return () => socket.off('postLiked', callback);
    }
  };

  const onPostDeleted = (callback) => {
    if (socket) {
      socket.on('postDeleted', callback);
      return () => socket.off('postDeleted', callback);
    }
  };

  const value = {
    socket,
    connected,
    onNewPost,
    onNewComment,
    onPostLiked,
    onPostDeleted
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
