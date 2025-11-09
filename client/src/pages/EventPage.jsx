import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, MapPin, Clock, Users, Plus } from 'lucide-react';
import { clubAPI } from '../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const EventPage = () => {
  const { clubId } = useParams();
  const [club, setClub] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (clubId) {
      loadClubAndEvents();
    }
  }, [clubId]);

  const loadClubAndEvents = async () => {
    setLoading(true);
    try {
      const [clubResponse, eventsResponse] = await Promise.all([
        clubAPI.getClubById(clubId),
        clubAPI.getClubEvents(clubId)
      ]);
      setClub(clubResponse.data);
      setEvents(eventsResponse.data);
    } catch (error) {
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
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
      <div className="max-w-4xl mx-auto px-4">
        {/* Club Header */}
        <div className="card p-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">{club?.name}</h1>
              <p className="text-gray-600 dark:text-gray-400">{club?.description}</p>
              <div className="flex items-center gap-2 mt-3">
                <Users size={18} className="text-gray-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {club?.members?.length || 0} members
                </span>
              </div>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary flex items-center gap-2"
            >
              <Plus size={20} />
              Create Event
            </button>
          </div>
        </div>

        {/* Events */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Upcoming Events</h2>
          {events.length === 0 ? (
            <div className="text-center py-12 card p-8">
              <Calendar size={48} className="mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400">
                No events scheduled yet. Create one!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map(event => (
                <EventCard key={event._id} event={event} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Event Modal */}
      {showCreateModal && (
        <CreateEventModal
          clubId={clubId}
          onClose={() => setShowCreateModal(false)}
          onCreated={loadClubAndEvents}
        />
      )}
    </div>
  );
};

const EventCard = ({ event }) => {
  const eventDate = new Date(event.date);
  const isPast = eventDate < new Date();

  return (
    <div className={`card p-6 ${isPast ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold mb-2">{event.title}</h3>
          <p className="text-gray-600 dark:text-gray-400">{event.description}</p>
        </div>
        {isPast && (
          <span className="px-3 py-1 bg-gray-200 dark:bg-gray-700 rounded-full text-sm">
            Past Event
          </span>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <Calendar size={18} />
          <span>{format(eventDate, 'MMMM dd, yyyy')}</span>
        </div>
        
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <Clock size={18} />
          <span>{format(eventDate, 'h:mm a')}</span>
        </div>

        {event.location && (
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <MapPin size={18} />
            <span>{event.location}</span>
          </div>
        )}
      </div>

      {!isPast && (
        <button className="btn btn-primary mt-4 w-full">
          RSVP
        </button>
      )}
    </div>
  );
};

const CreateEventModal = ({ clubId, onClose, onCreated }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    location: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Event title is required';
    } else if (formData.title.length > 200) {
      newErrors.title = 'Title cannot exceed 200 characters';
    }
    
    if (!formData.date) {
      newErrors.date = 'Event date and time is required';
    } else {
      const eventDate = new Date(formData.date);
      if (eventDate < new Date()) {
        newErrors.date = 'Event date must be in the future';
      }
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
      console.log('🔄 Creating event for club:', clubId);
      console.log('📤 Event data:', formData);
      
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        date: formData.date,
        location: formData.location.trim()
      };
      
      const response = await clubAPI.createEvent(clubId, payload);
      console.log('✅ Event created:', response.data);
      
      toast.success('Event created successfully!');
      onCreated();
      onClose();
    } catch (error) {
      console.error('❌ Create event error:', error);
      console.error('Response data:', error.response?.data);
      
      let errorMessage = 'Failed to create event';
      
      if (error.response?.data) {
        const data = error.response.data;
        
        // Handle validation errors
        if (data.errors && Array.isArray(data.errors)) {
          errorMessage = data.errors.join(', ');
        } else if (data.message) {
          errorMessage = data.message;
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
        <h2 className="text-2xl font-bold mb-4">Create Event</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Event Title {formData.title.length > 0 && `(${formData.title.length}/200)`}
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value });
                if (errors.title) setErrors({ ...errors, title: '' });
              }}
              className={`input ${errors.title ? 'border-red-500' : ''}`}
              placeholder="Hackathon 2025"
              maxLength={200}
              required
            />
            {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input min-h-[80px]"
              placeholder="Event details..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Date & Time</label>
            <input
              type="datetime-local"
              value={formData.date}
              onChange={(e) => {
                setFormData({ ...formData, date: e.target.value });
                if (errors.date) setErrors({ ...errors, date: '' });
              }}
              className={`input ${errors.date ? 'border-red-500' : ''}`}
              min={new Date().toISOString().slice(0, 16)}
              required
            />
            {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Location</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="input"
              placeholder="Main Auditorium"
            />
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

export default EventPage;
