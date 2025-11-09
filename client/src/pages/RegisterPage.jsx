import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, User, Building2, Hash, UserPlus, Check, X, AlertCircle } from 'lucide-react';

const DEPARTMENTS = [
  'Computer Science',
  'Engineering',
  'Business',
  'Arts',
  'Science',
  'Medicine',
  'Law',
  'Education'
];

const INTERESTS = [
  'Programming',
  'AI',
  'Sports',
  'Music',
  'Art',
  'Gaming',
  'Photography',
  'Travel',
  'Reading',
  'Cooking'
];

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: '',
    interests: [],
    bio: ''
  });
  const [loading, setLoading] = useState(false);
  const [emailValid, setEmailValid] = useState(null); // null = not checked, true = valid, false = invalid
  const [passwordStrength, setPasswordStrength] = useState({
    isValid: false,
    errors: []
  });
  const { register } = useAuth();
  const navigate = useNavigate();

  // Email validation
  useEffect(() => {
    if (!formData.email) {
      setEmailValid(null);
      return;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(formData.email);
    setEmailValid(isValid);
  }, [formData.email]);

  // Password strength validation
  useEffect(() => {
    if (!formData.password) {
      setPasswordStrength({ isValid: false, errors: [] });
      return;
    }

    const errors = [];
    
    if (formData.password.length < 8) {
      errors.push('At least 8 characters');
    }
    if (!/[A-Z]/.test(formData.password)) {
      errors.push('One uppercase letter');
    }
    if (!/[a-z]/.test(formData.password)) {
      errors.push('One lowercase letter');
    }
    if (!/[0-9]/.test(formData.password)) {
      errors.push('One number');
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(formData.password)) {
      errors.push('One special character');
    }

    setPasswordStrength({
      isValid: errors.length === 0,
      errors
    });
  }, [formData.password]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleInterestToggle = (interest) => {
    setFormData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    setLoading(true);

    const { confirmPassword, ...userData } = formData;
    const result = await register(userData);
    
    if (result.success) {
      navigate('/feed');
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700 dark:from-primary-800 dark:to-gray-900 px-4 py-8">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-8">
          <img src="/CuBuzz.svg" alt="CuBuzz Logo" className="h-20 w-auto mx-auto mb-4" />
          <p className="text-primary-100 text-lg">Connect with your campus community</p>
        </div>

        <div className="card p-8">
          <h2 className="text-2xl font-bold mb-6 text-center">Create Account</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Username</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    className="input pl-10"
                    placeholder="johndoe"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="input pl-10"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={`input pl-10 pr-10 ${
                    emailValid === true ? 'border-green-500 focus:border-green-500' : 
                    emailValid === false ? 'border-red-500 focus:border-red-500' : ''
                  }`}
                  placeholder="you@university.edu"
                  required
                />
                {emailValid === true && (
                  <Check className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-500" size={20} />
                )}
                {emailValid === false && (
                  <X className="absolute right-3 top-1/2 transform -translate-y-1/2 text-red-500" size={20} />
                )}
              </div>
              {emailValid === false && formData.email && (
                <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                  <AlertCircle size={14} />
                  Please enter a valid email address
                </p>
              )}
              {emailValid === true && (
                <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                  <Check size={14} />
                  Valid email address
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className={`input pl-10 pr-10 ${
                      formData.password && passwordStrength.isValid ? 'border-green-500 focus:border-green-500' :
                      formData.password && !passwordStrength.isValid ? 'border-red-500 focus:border-red-500' : ''
                    }`}
                    placeholder="••••••••"
                    required
                  />
                  {formData.password && passwordStrength.isValid && (
                    <Check className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-500" size={20} />
                  )}
                  {formData.password && !passwordStrength.isValid && (
                    <X className="absolute right-3 top-1/2 transform -translate-y-1/2 text-red-500" size={20} />
                  )}
                </div>
                {formData.password && !passwordStrength.isValid && passwordStrength.errors.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-red-500 text-xs font-semibold flex items-center gap-1">
                      <AlertCircle size={12} />
                      Password must include:
                    </p>
                    {passwordStrength.errors.map((error, index) => (
                      <p key={index} className="text-red-500 text-xs ml-4 flex items-center gap-1">
                        <X size={12} />
                        {error}
                      </p>
                    ))}
                  </div>
                )}
                {formData.password && passwordStrength.isValid && (
                  <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                    <Check size={14} />
                    Strong password
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className={`input pl-10 pr-10 ${
                      formData.confirmPassword && formData.password === formData.confirmPassword ? 'border-green-500 focus:border-green-500' :
                      formData.confirmPassword && formData.password !== formData.confirmPassword ? 'border-red-500 focus:border-red-500' : ''
                    }`}
                    placeholder="••••••••"
                    required
                  />
                  {formData.confirmPassword && formData.password === formData.confirmPassword && (
                    <Check className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-500" size={20} />
                  )}
                  {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                    <X className="absolute right-3 top-1/2 transform -translate-y-1/2 text-red-500" size={20} />
                  )}
                </div>
                {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                  <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                    <AlertCircle size={14} />
                    Passwords do not match
                  </p>
                )}
                {formData.confirmPassword && formData.password === formData.confirmPassword && (
                  <p className="text-green-500 text-sm mt-1 flex items-center gap-1">
                    <Check size={14} />
                    Passwords match
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Department</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="input pl-10"
                  required
                >
                  <option value="">Select your department</option>
                  {DEPARTMENTS.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                <Hash className="inline mr-1" size={16} />
                Interests (select at least 2)
              </label>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map(interest => (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => handleInterestToggle(interest)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      formData.interests.includes(interest)
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Bio (optional)</label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                className="input"
                placeholder="Tell us about yourself..."
                rows="3"
              />
            </div>

            <button
              type="submit"
              disabled={loading || formData.interests.length < 2}
              className="btn btn-primary w-full flex items-center justify-center gap-2"
            >
              {loading ? (
                'Creating account...'
              ) : (
                <>
                  <UserPlus size={20} />
                  Create Account
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Already have an account?{' '}
              <Link to="/login" className="text-primary-600 dark:text-primary-400 hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
