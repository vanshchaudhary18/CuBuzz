import { useState } from 'react';
import { Heart, MessageCircle, Trash2, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { postAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import CommentsSection from './CommentsSection';
import { getImageUrl } from '../utils/imageUtils';

const PostCard = ({ post, onUpdate, onDelete }) => {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [liked, setLiked] = useState(post.likes?.includes(user?._id) || false);
  const [likeCount, setLikeCount] = useState(post.likesCount || 0);
  const [commentCount, setCommentCount] = useState(post.commentsCount || 0);
  const [deleting, setDeleting] = useState(false);

  const handleLike = async () => {
    try {
      console.log('🔄 Toggling like for post:', post._id);
      const response = await postAPI.likePost(post._id);
      console.log('✅ Like toggled:', response.data);
      
      setLiked(response.data.liked);
      setLikeCount(response.data.likesCount);
    } catch (error) {
      console.error('❌ Like error:', error);
      const errorMessage = error.message || 'Failed to update like';
      toast.error(errorMessage);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) {
      return;
    }

    setDeleting(true);
    try {
      console.log('🔄 Deleting post:', post._id);
      await postAPI.deletePost(post._id);
      console.log('✅ Post deleted');
      
      toast.success('Post deleted successfully');
      onDelete(post._id);
    } catch (error) {
      console.error('❌ Delete post error:', error);
      const errorMessage = error.message || 'Failed to delete post';
      toast.error(errorMessage);
      setDeleting(false);
    }
  };

  const handleCommentAdded = () => {
    setCommentCount(prev => prev + 1);
  };

  const isOwner = user?._id === post.author?._id || user?._id === post.author;
  const isAdmin = user?.role === 'admin';

  return (
    <div className="card p-4 mb-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
            {post.author?.avatarUrl ? (
              <img src={getImageUrl(post.author.avatarUrl)} alt={post.author?.name} className="w-10 h-10 rounded-full object-cover" />
            ) : (
              <User className="text-primary-600 dark:text-primary-400" size={24} />
            )}
          </div>
          <div>
            <h3 className="font-semibold">{post.author?.name || 'Anonymous'}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              @{post.author?.username || 'unknown'} • {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>

        {(isOwner || isAdmin) && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-red-500 hover:text-red-600 p-2"
            title="Delete post"
          >
            <Trash2 size={20} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="mb-3">
        <p className="whitespace-pre-wrap">{post.content}</p>
        
        {post.hashtags?.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {post.hashtags.map((tag, index) => (
              <span key={index} className="text-primary-600 dark:text-primary-400 text-sm">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {post.mentions?.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {post.mentions.map((mention, index) => (
              <span key={index} className="text-primary-600 dark:text-primary-400 text-sm">
                @{mention}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Image */}
      {post.imageUrl && (
        <div className="mb-3 rounded-lg overflow-hidden">
          <img
            src={getImageUrl(post.imageUrl)}
            alt="Post content"
            className="w-full max-h-96 object-cover"
          />
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-6 pt-3 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={handleLike}
          className={`flex items-center gap-2 transition-colors ${
            liked
              ? 'text-red-500'
              : 'text-gray-600 dark:text-gray-400 hover:text-red-500'
          }`}
        >
          <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
          <span>{likeCount}</span>
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
        >
          <MessageCircle size={20} />
          <span>{commentCount}</span>
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <CommentsSection
          postId={post._id}
          onCommentAdded={handleCommentAdded}
        />
      )}
    </div>
  );
};

export default PostCard;
