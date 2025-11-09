import { useState, useEffect } from 'react';
import { postAPI } from '../services/api';
import { Send, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { getImageUrl } from '../utils/imageUtils';

const CommentsSection = ({ postId, onCommentAdded }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingComments, setLoadingComments] = useState(true);

  useEffect(() => {
    loadComments();
  }, [postId]);

  const loadComments = async () => {
    try {
      console.log('🔄 Loading comments for post:', postId);
      const response = await postAPI.getComments(postId);
      console.log('✅ Comments loaded:', response.data);
      
      // Handle both response formats: { comments: [] } or direct array
      const commentsData = response.data.comments || response.data;
      setComments(commentsData);
    } catch (error) {
      console.error('❌ Load comments error:', error);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!newComment.trim()) return;

    setLoading(true);
    try {
      console.log('🔄 Adding comment to post:', postId);
      const response = await postAPI.addComment(postId, newComment.trim());
      console.log('✅ Comment added:', response.data);
      
      setComments([...comments, response.data]);
      setNewComment('');
      onCommentAdded();
      toast.success('Comment added successfully');
    } catch (error) {
      console.error('❌ Add comment error:', error);
      const errorMessage = error.message || 'Failed to add comment';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment..."
          className="input flex-1"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !newComment.trim()}
          className="btn btn-primary"
        >
          <Send size={20} />
        </button>
      </form>

      {/* Comments List */}
      <div className="space-y-3">
        {loadingComments ? (
          <p className="text-center text-gray-500">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="text-center text-gray-500">No comments yet. Be the first!</p>
        ) : (
          comments.map((comment) => (
            <div key={comment._id} className="flex gap-2">
              <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center flex-shrink-0">
                {comment.author?.avatarUrl ? (
                  <img src={getImageUrl(comment.author.avatarUrl)} alt={comment.author?.name} className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <User className="text-primary-600 dark:text-primary-400" size={16} />
                )}
              </div>
              <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm">{comment.author?.name || 'Anonymous'}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm">{comment.contentText || comment.text}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CommentsSection;
