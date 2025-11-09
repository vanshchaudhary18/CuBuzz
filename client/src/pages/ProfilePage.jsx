import { useState, useEffect } from 'react';
import { User, Mail, Building2, Hash, Edit2, Save, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { userAPI } from '../services/api';
import toast from 'react-hot-toast';
import { getImageUrl } from '../utils/imageUtils';

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    department: '',
    interests: [],
    avatarUrl: ''
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        bio: user.bio || '',
        department: user.department || '',
        interests: user.interests || [],
        avatarUrl: user.avatarUrl || ''
      });
    }
  }, [user]);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }
      
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image too large. Maximum size is 5MB');
        return;
      }

      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('🔄 Updating profile...', {
        ...formData,
        hasAvatarFile: !!avatarFile
      });

      // First, update avatar if a new file was selected
      if (avatarFile) {
        console.log('📸 Uploading new avatar...');
        const avatarResponse = await userAPI.updateAvatar(avatarFile);
        console.log('✅ Avatar uploaded:', avatarResponse.data);
        
        // Update formData with new avatar URL
        formData.avatarUrl = avatarResponse.data.avatarUrl;
      }

      // Then update profile fields
      console.log('📝 Updating profile fields...');
      const response = await userAPI.updateProfile(formData);
      console.log('✅ Profile updated:', response.data);
      
      updateUser(response.data.user || response.data);
      toast.success('Profile updated successfully!');
      
      // Reset avatar file state
      setAvatarFile(null);
      setAvatarPreview(null);
      setEditing(false);
    } catch (error) {
      console.error('❌ Profile update error:', error);
      const errorMessage = error.message || error.response?.data?.message || 'Failed to update profile';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user.name || '',
      bio: user.bio || '',
      department: user.department || '',
      interests: user.interests || [],
      avatarUrl: user.avatarUrl || ''
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setEditing(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-16 pb-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="card p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <h1 className="text-3xl font-bold">Profile</h1>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="btn btn-primary flex items-center gap-2"
              >
                <Edit2 size={18} />
                Edit Profile
              </button>
            )}
          </div>

          {/* Profile Content */}
          {editing ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Avatar */}
              <div className="flex flex-col items-center">
                <div className="w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4 relative">
                  {avatarPreview || formData.avatarUrl ? (
                    <img
                      src={avatarPreview || getImageUrl(formData.avatarUrl)}
                      alt={formData.name}
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  ) : (
                    <User className="text-primary-600 dark:text-primary-400" size={48} />
                  )}
                  <label className="absolute bottom-0 right-0 bg-primary-600 hover:bg-primary-700 text-white rounded-full p-2 cursor-pointer transition-colors">
                    <Edit2 size={16} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                  Click the icon to upload a new avatar (max 5MB)
                </p>
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input"
                  required
                />
              </div>

              {/* Bio */}
              <div>
                <label className="block text-sm font-medium mb-2">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="input min-h-[100px]"
                  placeholder="Tell us about yourself..."
                  maxLength={500}
                />
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {formData.bio.length}/500 characters
                </p>
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <Building2 className="inline mr-1" size={16} />
                  Department
                </label>
                <input
                  type="text"
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="input"
                  placeholder="Computer Science"
                />
              </div>

              {/* Interests */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <Hash className="inline mr-1" size={16} />
                  Interests (comma separated)
                </label>
                <input
                  type="text"
                  value={Array.isArray(formData.interests) ? formData.interests.join(', ') : ''}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    interests: e.target.value.split(',').map(i => i.trim()).filter(Boolean)
                  })}
                  className="input"
                  placeholder="Programming, AI, Music"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="btn btn-secondary flex items-center gap-2 flex-1"
                >
                  <X size={18} />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary flex items-center gap-2 flex-1"
                >
                  <Save size={18} />
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              {/* Avatar & Basic Info */}
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
                  {user.avatarUrl ? (
                    <img
                      src={getImageUrl(user.avatarUrl)}
                      alt={user.name}
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  ) : (
                    <User className="text-primary-600 dark:text-primary-400" size={48} />
                  )}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">{user.name}</h2>
                  <p className="text-gray-600 dark:text-gray-400">@{user.username}</p>
                  {user.role === 'admin' && (
                    <span className="inline-block mt-2 px-3 py-1 bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300 rounded-full text-sm font-medium">
                      Admin
                    </span>
                  )}
                </div>
              </div>

              {/* Bio */}
              {user.bio && (
                <div>
                  <h3 className="font-semibold mb-2">About</h3>
                  <p className="text-gray-600 dark:text-gray-400">{user.bio}</p>
                </div>
              )}

              {/* Details */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                  <Mail size={20} />
                  <span>{user.email}</span>
                </div>

                {user.department && (
                  <div className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
                    <Building2 size={20} />
                    <span>{user.department}</span>
                  </div>
                )}

                {user.interests && user.interests.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Hash size={20} className="text-gray-600 dark:text-gray-400" />
                      <span className="font-semibold">Interests</span>
                    </div>
                    <div className="flex flex-wrap gap-2 ml-7">
                      {user.interests.map((interest, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-300 rounded-full text-sm"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">0</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Posts</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">0</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Likes</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">0</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Comments</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
