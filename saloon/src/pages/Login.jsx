import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ShieldCheck, Mail, Lock, ArrowRight, Loader2, Phone, UserPlus, Store, MapPin, PhoneCall, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { loginOwner, loginBarber, registerOwner, createSaloon } from '../services/authService';
import './Login.css';

const Login = () => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [step, setStep] = useState(1); // 1: User details, 2: Saloon details (for owner)
  const [role, setRole] = useState('owner');
  
  // Form States
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    // Saloon Details
    saloonName: '',
    location: '',
    contact: '',
    batchDuration: 30,
    openingHours: {
      open: '09:00',
      close: '21:00'
    }
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login, user, role: currentRole } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  React.useEffect(() => {
    if (user && currentRole) {
      navigate(currentRole === 'barber' ? '/barber-dashboard' : '/');
    }
  }, [user, currentRole, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleOpeningHoursChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      openingHours: { ...prev.openingHours, [field]: value }
    }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      let response;
      if (role === 'owner') {
        response = await loginOwner(formData.email, formData.password);
      } else {
        response = await loginBarber(formData.email, formData.password);
      }
      
      login(response.data.user, role);
      navigate(role === 'barber' ? '/barber-dashboard' : '/');

    } catch (err) {
      setError(err || 'Failed to sign in. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (role === 'owner' && step === 1) {
      setStep(2);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // 1. Register Owner
      const registerResponse = await registerOwner({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password
      });

      // 2. Login to get token for subsequent requests
      const loginResponse = await loginOwner(formData.email, formData.password);
      login(loginResponse.data.user, 'owner');

      // 3. Create Saloon
      await createSaloon({
        name: formData.saloonName,
        location: formData.location,
        contact: formData.contact,
        openingHours: formData.openingHours,
        batchDuration: formData.batchDuration
      });

      navigate(role === 'barber' ? '/barber-dashboard' : '/');

    } catch (err) {
      setError(err || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-visual">
        <div className="visual-content">
          <h1 className="gradient-text">{isRegisterMode ? 'Join NextCut' : 'NextCut Portal'}</h1>
          <p>
            {isRegisterMode 
              ? 'Start your journey and manage your business like a pro.' 
              : 'Seamless management for salon owners and professional barbers.'}
          </p>
        </div>
      </div>

      <div className="login-form-container">
        <div className="login-box glass-card">
          <div className="role-switcher">
            <button 
              className={role === 'owner' ? 'role-btn active' : 'role-btn'} 
              onClick={() => { setRole('owner'); setError(''); setStep(1); }}
              disabled={isRegisterMode && step === 2}
            >
              <ShieldCheck size={18} />
              Owner
            </button>
            <button 
              className={role === 'barber' ? 'role-btn active' : 'role-btn'} 
              onClick={() => { setRole('barber'); setError(''); setIsRegisterMode(false); }}
              disabled={isRegisterMode}
            >
              <User size={18} />
              Barber
            </button>
          </div>

          <div className="login-header">
            <h2>
              {isRegisterMode 
                ? (role === 'owner' ? (step === 1 ? 'Owner Registration' : 'Saloon Details') : 'Register')
                : (role === 'owner' ? 'Owner Login' : 'Barber Login')}
            </h2>
            <p>
              {isRegisterMode 
                ? (step === 1 ? 'Create your owner account' : 'Tell us about your salon')
                : 'Enter your details to access your workspace'}
            </p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form className="login-form" onSubmit={isRegisterMode ? handleRegister : handleLogin}>
            {isRegisterMode && step === 1 && (
              <div className="input-group">
                <label>Full Name</label>
                <div className="input-wrapper">
                  <UserPlus className="input-icon" size={18} />
                  <input 
                    name="name"
                    type="text" 
                    placeholder="John Doe" 
                    value={formData.name}
                    onChange={handleInputChange}
                    required 
                  />
                </div>
              </div>
            )}

            {isRegisterMode && step === 1 && (
              <div className="input-group">
                <label>Phone Number</label>
                <div className="input-wrapper">
                  <Phone className="input-icon" size={18} />
                  <input 
                    name="phone"
                    type="tel" 
                    placeholder="+1 234 567 890" 
                    value={formData.phone}
                    onChange={handleInputChange}
                    required 
                  />
                </div>
              </div>
            )}

            {(!isRegisterMode || step === 1) && (
              <>
                <div className="input-group">
                  <label>Email</label>
                  <div className="input-wrapper">
                    <Mail className="input-icon" size={18} />
                    <input 
                      name="email"
                      type="email" 
                      placeholder="admin@nextcut.com" 
                      value={formData.email}
                      onChange={handleInputChange}
                      required 
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label>Password</label>
                  <div className="input-wrapper">
                    <Lock className="input-icon" size={18} />
                    <input 
                      name="password"
                      type="password" 
                      placeholder="••••••••" 
                      value={formData.password}
                      onChange={handleInputChange}
                      required 
                    />
                  </div>
                </div>
              </>
            )}

            {isRegisterMode && step === 2 && (
              <>
                <div className="input-group">
                  <label>Saloon Name</label>
                  <div className="input-wrapper">
                    <Store className="input-icon" size={18} />
                    <input 
                      name="saloonName"
                      type="text" 
                      placeholder="Premium Cuts" 
                      value={formData.saloonName}
                      onChange={handleInputChange}
                      required 
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label>Location</label>
                  <div className="input-wrapper">
                    <MapPin className="input-icon" size={18} />
                    <input 
                      name="location"
                      type="text" 
                      placeholder="123 Street, City" 
                      value={formData.location}
                      onChange={handleInputChange}
                      required 
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label>Business Contact</label>
                  <div className="input-wrapper">
                    <PhoneCall className="input-icon" size={18} />
                    <input 
                      name="contact"
                      type="tel" 
                      placeholder="+1 987 654 321" 
                      value={formData.contact}
                      onChange={handleInputChange}
                      required 
                    />
                  </div>
                </div>

                <div className="input-row">
                  <div className="input-group">
                    <label>Opening</label>
                    <div className="input-wrapper">
                      <Clock className="input-icon" size={18} />
                      <input 
                        type="time" 
                        value={formData.openingHours.open}
                        onChange={(e) => handleOpeningHoursChange('open', e.target.value)}
                        required 
                      />
                    </div>
                  </div>
                  <div className="input-group">
                    <label>Closing</label>
                    <div className="input-wrapper">
                      <Clock className="input-icon" size={18} />
                      <input 
                        type="time" 
                        value={formData.openingHours.close}
                        onChange={(e) => handleOpeningHoursChange('close', e.target.value)}
                        required 
                      />
                    </div>
                  </div>
                </div>

                <div className="input-group">
                  <label>Slot Duration (minutes)</label>
                  <div className="input-wrapper">
                    <Clock className="input-icon" size={18} />
                    <input 
                      name="batchDuration"
                      type="number" 
                      placeholder="30" 
                      value={formData.batchDuration}
                      onChange={handleInputChange}
                      min="1"
                      required 
                    />
                  </div>
                </div>
              </>
            )}

            <button type="submit" className="btn-primary login-btn" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  {isRegisterMode ? (step === 1 ? 'Next Step' : 'Create Saloon & Finish') : 'Sign In'}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
            
            {isRegisterMode && step === 2 && (
              <button type="button" className="btn-back" onClick={() => setStep(1)}>
                Back to Owner Info
              </button>
            )}
          </form>

          <div className="login-footer">
            <p>
              {isRegisterMode ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button 
                className="gradient-text auth-toggle" 
                onClick={() => { 
                  setIsRegisterMode(!isRegisterMode); 
                  setError(''); 
                  setStep(1);
                  if (role === 'barber') setRole('owner');
                }}
              >
                {isRegisterMode ? 'Sign In' : 'Register as Owner'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
