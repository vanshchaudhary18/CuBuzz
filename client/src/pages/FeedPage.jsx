import { useState, useEffect, useRef, useCallback } from 'react';
import { useInView } from 'react-intersection-observer';
import { Plus, Filter, TrendingUp, Users, Sparkles } from 'lucide-react';
import { postAPI } from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import PostCard from '../components/PostCard';
import CreatePostModal from '../components/CreatePostModal';
import toast from 'react-hot-toast';

const FeedPage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [feedType, setFeedType] = useState('recent'); // recent, department, interests
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { onNewPost, onNewComment, onPostLiked, onPostDeleted } = useSocket();

  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0.5
  });

  // Load initial posts
  useEffect(() => {
    loadPosts(true);
  }, [feedType]);

  // Infinite scroll
  useEffect(() => {
    if (inView && hasMore && !loading) {
      loadPosts(false);
    }
  }, [inView, hasMore, loading]);

  // Socket.io real-time updates
  useEffect(() => {
    const unsubscribeNewPost = onNewPost((newPost) => {
      console.log('New post received:', newPost);
      setPosts(prev => [newPost, ...prev]);
      toast.success('New post added!', { icon: '🆕' });
    });

    const unsubscribeNewComment = onNewComment((data) => {
      console.log('New comment:', data);
      setPosts(prev => prev.map(post =>
        post._id === data.postId
          ? { ...post, commentsCount: (post.commentsCount || 0) + 1 }
          : post
      ));
    });

    const unsubscribePostLiked = onPostLiked((data) => {
      console.log('Post liked:', data);
      setPosts(prev => prev.map(post =>
        post._id === data.postId
          ? { ...post, likesCount: data.likesCount }
          : post
      ));
    });

    const unsubscribePostDeleted = onPostDeleted((data) => {
      console.log('Post deleted:', data);
      setPosts(prev => prev.filter(post => post._id !== data.postId));
      toast.success('Post was deleted');
    });

    return () => {
      if (unsubscribeNewPost) unsubscribeNewPost();
      if (unsubscribeNewComment) unsubscribeNewComment();
      if (unsubscribePostLiked) unsubscribePostLiked();
      if (unsubscribePostDeleted) unsubscribePostDeleted();
    };
  }, []);

  const loadPosts = async (reset = false) => {
    setLoading(true);
    try {
      const currentPage = reset ? 1 : page;
      const params = {
        page: currentPage,
        limit: 10
      };

      console.log(`🔄 Loading ${feedType} feed, page ${currentPage}...`);

      let response;
      if (feedType === 'recent') {
        response = await postAPI.getFeed(params);
      } else if (feedType === 'department') {
        response = await postAPI.getDepartmentFeed(params);
      } else if (feedType === 'interests') {
        response = await postAPI.getInterestsFeed(params);
      }

      console.log('✅ Posts loaded:', response.data);
      
      // Handle both response formats: { posts: [] } or direct array
      const newPosts = response.data.posts || response.data;
      
      if (reset) {
        setPosts(newPosts);
        setPage(2);
      } else {
        setPosts(prev => [...prev, ...newPosts]);
        setPage(prev => prev + 1);
      }

      setHasMore(newPosts.length === 10);
    } catch (error) {
      console.error('❌ Load posts error:', error);
      const errorMessage = error.message || 'Failed to load posts';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts(prev => [newPost, ...prev]);
  };

  const handlePostDeleted = (postId) => {
    setPosts(prev => prev.filter(post => post._id !== postId));
  };

  const handleFeedTypeChange = (type) => {
    // Don't reset if clicking the same filter
    if (type === feedType) {
      return;
    }
    setFeedType(type);
    setPosts([]);
    setPage(1);
    setHasMore(true);
  };

  return (
    <div className="min-h-screen pt-16 pb-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Feed</h1>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <Plus size={20} />
            Create Post
          </button>
        </div>

        {/* Feed Filters */}
        <div className="card p-4 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Filter size={20} className="text-gray-600 dark:text-gray-400" />
            <span className="font-medium">Filter Feed</span>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => handleFeedTypeChange('recent')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                feedType === 'recent'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700'
              }`}
            >
              <TrendingUp size={18} />
              Recent
            </button>
            <button
              onClick={() => handleFeedTypeChange('department')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                feedType === 'department'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700'
              }`}
            >
              <Users size={18} />
              My Department
            </button>
            <button
              onClick={() => handleFeedTypeChange('interests')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                feedType === 'interests'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700'
              }`}
            >
              <Sparkles size={18} />
              My Interests
            </button>
          </div>
        </div>

        {/* Posts */}
        {loading && posts.length === 0 ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12 card p-8">
            <p className="text-xl text-gray-600 dark:text-gray-400">
              No posts yet. Be the first to share something!
            </p>
          </div>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onDelete={handlePostDeleted}
              />
            ))}

            {/* Infinite Scroll Trigger */}
            {hasMore && (
              <div ref={loadMoreRef} className="py-8 text-center">
                {loading && (
                  <>
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">Loading more...</p>
                  </>
                )}
              </div>
            )}

            {!hasMore && posts.length > 0 && (
              <p className="text-center py-8 text-gray-600 dark:text-gray-400">
                You've reached the end! 🎉
              </p>
            )}
          </>
        )}
      </div>

      {/* Create Post Modal */}
      <CreatePostModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onPostCreated={handlePostCreated}
      />
    </div>
  );
};

export default FeedPage;
