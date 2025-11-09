import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log detailed error information
    console.error('❌ API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data
    });

    if (error.response?.status === 401) {
      // Token expired or invalid
      console.warn('🔒 Unauthorized - redirecting to login');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    // Enhance error object with more details
    const enhancedError = new Error(
      error.response?.data?.message || error.message || 'Network error'
    );
    enhancedError.status = error.response?.status;
    enhancedError.url = error.config?.url;
    enhancedError.method = error.config?.method;
    enhancedError.originalError = error;

    return Promise.reject(enhancedError);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  getProfile: () => api.get('/api/auth/profile')
};

// Post APIs
export const postAPI = {
  getFeed: (params) => api.get('/api/posts/feed', { params }),
  getDepartmentFeed: (params) => api.get('/api/posts/feed/department', { params }),
  getInterestsFeed: (params) => api.get('/api/posts/feed/interests', { params }),
  getPostById: (id) => api.get(`/api/posts/${id}`),
  createPost: (data) => {
    const formData = new FormData();
    
    // Add text content
    if (data.contentText) {
      formData.append('contentText', data.contentText);
    }
    
    // Add arrays as JSON strings
    if (data.hashtags) {
      formData.append('hashtags', JSON.stringify(data.hashtags));
    }
    if (data.mentions) {
      formData.append('mentions', JSON.stringify(data.mentions));
    }
    
    // Add image file
    if (data.image) {
      formData.append('image', data.image);
    }

    console.log('📦 FormData prepared:', {
      contentText: data.contentText,
      hashtags: data.hashtags,
      mentions: data.mentions,
      hasImage: !!data.image,
      imageType: data.image?.type,
      imageSize: data.image?.size
    });
    
    // Let axios set Content-Type with boundary automatically
    return api.post('/api/posts', formData, {
      headers: { 
        'Content-Type': 'multipart/form-data'
      }
    });
  },
  updatePost: (id, data) => api.put(`/api/posts/${id}`, data),
  deletePost: (id) => api.delete(`/api/posts/${id}`),
  likePost: (id) => api.post(`/api/posts/${id}/like`),
  addComment: (id, text) => api.post(`/api/posts/${id}/comments`, { contentText: text }),
  getComments: (id) => api.get(`/api/posts/${id}/comments`)
};

// Club APIs
export const clubAPI = {
  getClubs: () => api.get('/api/clubs'),
  getMyClubs: () => api.get('/api/clubs/my'), // Fixed: was /my-clubs, backend uses /my
  getClubById: (id) => api.get(`/api/clubs/${id}`),
  
  createClub: (data) => {
    console.log('🔄 clubAPI.createClub called with:', data);
    return api.post('/api/clubs', data)
      .then(response => {
        console.log('✅ clubAPI.createClub success:', response.data);
        return response;
      })
      .catch(error => {
        console.error('❌ clubAPI.createClub error:', error.response?.data || error.message);
        throw error;
      });
  },
  
  joinClub: (id) => api.post(`/api/clubs/${id}/join`),
  leaveClub: (id) => api.post(`/api/clubs/${id}/leave`),
  
  createEvent: (clubId, data) => {
    console.log('🔄 clubAPI.createEvent called:', { clubId, data });
    return api.post(`/api/clubs/${clubId}/events`, data)
      .then(response => {
        console.log('✅ clubAPI.createEvent success:', response.data);
        return response;
      })
      .catch(error => {
        console.error('❌ clubAPI.createEvent error:', error.response?.data || error.message);
        throw error;
      });
  },
  
  getClubEvents: (clubId) => api.get(`/api/clubs/${clubId}/events`)
};

// User APIs
export const userAPI = {
  getProfile: (id) => api.get(`/api/users/${id}`),
  getCurrentProfile: () => api.get('/api/users/profile'),
  updateProfile: (data) => {
    console.log('📤 Updating profile:', data);
    
    // Send as JSON (not FormData for text fields)
    return api.put('/api/users/profile', {
      name: data.name,
      bio: data.bio,
      department: data.department,
      interests: data.interests,
      avatarUrl: data.avatarUrl
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
  },
  updateAvatar: (file) => {
    console.log('📤 Updating avatar:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    const formData = new FormData();
    formData.append('avatar', file);
    
    return api.put('/api/users/avatar', formData, {
      headers: { 
        'Content-Type': 'multipart/form-data'
      }
    });
  }
};

// Admin APIs
export const adminAPI = {
  getStats: () => api.get('/api/admin/stats'),
  deletePost: (id) => api.delete(`/api/admin/posts/${id}`),
  deleteUser: (id) => api.delete(`/api/admin/users/${id}`)
};

export default api;
