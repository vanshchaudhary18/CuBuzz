import { useState, useEffect } from 'react';
import { Users, Plus, LogIn, LogOut, Calendar } from 'lucide-react';
import { clubAPI } from '../services/api';
import toast from 'react-hot-toast';

const ClubListPage = () => {
  const [clubs, setClubs] = useState([]);
  const [myClubs, setMyClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadClubs();
  }, []);

  const loadClubs = async () => {
    setLoading(true);
    try {
      const [clubsResponse, myClubsResponse] = await Promise.all([
        clubAPI.getClubs(),
        clubAPI.getMyClubs()
      ]);
      // Handle response format: API returns { clubs: [], count: N }
      setClubs(clubsResponse.data.clubs || []);
      setMyClubs(myClubsResponse.data.clubs || []);
    } catch (error) {
      console.error('Failed to load clubs:', error);
      toast.error('Failed to load clubs');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinLeave = async (clubId, isMember) => {
    try {
      if (isMember) {
        await clubAPI.leaveClub(clubId);
        toast.success('Left club');
      } else {
        await clubAPI.joinClub(clubId);
        toast.success('Joined club!');
      }
      loadClubs();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    }
  };

  const isMember = (clubId) => {
    return myClubs.some(club => club._id === clubId);
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-16 pb-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Campus Clubs</h1>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <Plus size={20} />
            Create Club
          </button>
        </div>

        {/* My Clubs */}
        {myClubs.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-4">My Clubs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myClubs.map(club => (
                <ClubCard
                  key={club._id}
                  club={club}
                  isMember={true}
                  onAction={() => handleJoinLeave(club._id, true)}
                />
              ))}
            </div>
          </div>
        )}

        {/* All Clubs */}
        <div>
          <h2 className="text-xl font-bold mb-4">Discover Clubs</h2>
          {clubs.length === 0 ? (
            <div className="text-center py-12 card p-8">
              <p className="text-gray-600 dark:text-gray-400">
                No clubs yet. Create the first one!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {clubs.map(club => (
                <ClubCard
                  key={club._id}
                  club={club}
                  isMember={isMember(club._id)}
                  onAction={() => handleJoinLeave(club._id, isMember(club._id))}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Club Modal */}
      {showCreateModal && (
        <CreateClubModal
          onClose={() => setShowCreateModal(false)}
          onCreated={loadClubs}
        />
      )}
    </div>
  );
};

const ClubCard = ({ club, isMember, onAction }) => {
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
            <Users className="text-primary-600 dark:text-primary-400" size={24} />
          </div>
          <div>
            <h3 className="font-bold">{club.name}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {club.members?.length || 0} members
            </p>
          </div>
        </div>
      </div>

      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        {club.description}
      </p>

      {club.category && (
        <span className="inline-block px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded-full text-sm mb-4">
          {club.category}
        </span>
      )}

      <button
        onClick={onAction}
        className={`btn w-full flex items-center justify-center gap-2 ${
          isMember ? 'btn-secondary' : 'btn-primary'
        }`}
      >
        {isMember ? (
          <>
            <LogOut size={18} />
            Leave Club
          </>
        ) : (
          <>
            <LogIn size={18} />
            Join Club
          </>
        )}
      </button>

      {isMember && (
        <a
          href={`/clubs/${club._id}/events`}
          className="btn btn-secondary w-full flex items-center justify-center gap-2 mt-2"
        >
          <Calendar size={18} />
          View Events
        </a>
      )}
    </div>
  );
};

const CreateClubModal = ({ onClose, onCreated }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Club name is required';
    } else if (formData.name.length > 100) {
      newErrors.name = 'Club name cannot exceed 100 characters';
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.length > 2000) {
      newErrors.description = 'Description cannot exceed 2000 characters';
    }
    
    if (!formData.category) {
      newErrors.category = 'Please select a category';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }
    
    setLoading(true);

    try {
      console.log('🔄 Creating club...', formData);
      
      // Backend expects lowercase category
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        category: formData.category.toLowerCase()
      };
      
      console.log('📤 Sending payload:', payload);
      const response = await clubAPI.createClub(payload);
      console.log('✅ Club created:', response.data);
      
      toast.success('Club created successfully!');
      onCreated();
      onClose();
    } catch (error) {
      console.error('❌ Create club error:', error);
      console.error('Response data:', error.response?.data);
      
      let errorMessage = 'Failed to create club';
      
      if (error.response?.data) {
        const data = error.response.data;
        
        // Handle validation errors
        if (data.errors && Array.isArray(data.errors)) {
          errorMessage = data.errors.join(', ');
        } else if (data.message) {
          errorMessage = data.message;
        }
        
        // Show which field is missing
        if (data.received) {
          console.log('Missing fields:', data.received);
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="card max-w-md w-full p-6">
        <h2 className="text-2xl font-bold mb-4">Create New Club</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Club Name {formData.name.length > 0 && `(${formData.name.length}/100)`}
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              className={`input ${errors.name ? 'border-red-500' : ''}`}
              placeholder="Computer Science Club"
              maxLength={100}
              required
            />
            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Description {formData.description.length > 0 && `(${formData.description.length}/2000)`}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => {
                setFormData({ ...formData, description: e.target.value });
                if (errors.description) setErrors({ ...errors, description: '' });
              }}
              className={`input min-h-[100px] ${errors.description ? 'border-red-500' : ''}`}
              placeholder="What is your club about?"
              maxLength={2000}
              required
            />
            {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Category</label>
            <select
              value={formData.category}
              onChange={(e) => {
                setFormData({ ...formData, category: e.target.value });
                if (errors.category) setErrors({ ...errors, category: '' });
              }}
              className={`input ${errors.category ? 'border-red-500' : ''}`}
              required
            >
              <option value="">Select category</option>
              <option value="academic">Academic</option>
              <option value="sports">Sports</option>
              <option value="arts">Arts</option>
              <option value="technology">Technology</option>
              <option value="social">Social</option>
              <option value="cultural">Cultural</option>
              <option value="other">Other</option>
            </select>
            {errors.category && <p className="text-red-500 text-sm mt-1">{errors.category}</p>}
          </div>

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary flex-1">
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClubListPage;
