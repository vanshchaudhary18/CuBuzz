import { useState } from 'react';
import { X, Image as ImageIcon, Hash, AtSign, Loader } from 'lucide-react';
import { postAPI } from '../services/api';
import toast from 'react-hot-toast';

const CreatePostModal = ({ isOpen, onClose, onPostCreated }) => {
  const [content, setContent] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [hashtags, setHashtags] = useState('');
  const [mentions, setMentions] = useState('');
  const [loading, setLoading] = useState(false);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!content.trim()) {
      toast.error('Post content is required');
      return;
    }

    setLoading(true);

    try {
      console.log('🔄 Creating post...', { content, hashtags, mentions, hasImage: !!image });
      
      const postData = {
        contentText: content.trim(), // Fixed: backend expects 'contentText'
        hashtags: hashtags.split(',').map(t => t.trim()).filter(Boolean),
        mentions: mentions.split(',').map(m => m.trim()).filter(Boolean)
      };

      if (image) {
        postData.image = image;
      }

      console.log('📤 Sending post data:', postData);
      const response = await postAPI.createPost(postData);
      console.log('✅ Post created:', response.data);
      
      toast.success('Post created successfully!');
      onPostCreated(response.data);
      handleClose();
    } catch (error) {
      console.error('❌ Create post error:', error);
      const errorMessage = error.message || error.response?.data?.message || 'Failed to create post';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setContent('');
    setImage(null);
    setImagePreview(null);
    setHashtags('');
    setMentions('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="card max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-slide-up">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold">Create Post</h2>
          <button onClick={handleClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="input min-h-[120px]"
              placeholder="What's buzzing on campus?"
              required
            />
          </div>

          {imagePreview && (
            <div className="relative">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full rounded-lg max-h-96 object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setImage(null);
                  setImagePreview(null);
                }}
                className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
              >
                <X size={20} />
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              <Hash className="inline mr-1" size={16} />
              Hashtags (comma separated)
            </label>
            <input
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              className="input"
              placeholder="campus, events, coding"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              <AtSign className="inline mr-1" size={16} />
              Mentions (comma separated usernames)
            </label>
            <input
              type="text"
              value={mentions}
              onChange={(e) => setMentions(e.target.value)}
              className="input"
              placeholder="user1, user2"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
            <div>
              <label className="cursor-pointer text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-2">
                <ImageIcon size={24} />
                <span>Add Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="btn btn-secondary"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary flex items-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader className="animate-spin" size={20} />
                    Posting...
                  </>
                ) : (
                  'Post'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePostModal;
