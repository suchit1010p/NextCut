import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, Scissors, ArrowRight, Phone, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { createBooking } from '../services/bookingService';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from || '/';

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate(redirectPath, { replace: true });
    }
  }, [user, navigate, redirectPath]);

  // Ensure smooth scroll if needed
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [isLogin]);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: ""
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData.name, formData.email, formData.phone, formData.password);
      }
      
      // Check for pending booking
      const pendingBooking = sessionStorage.getItem('pendingBooking');
      if (pendingBooking) {
        try {
          const bookingData = JSON.parse(pendingBooking);
          const response = await createBooking(bookingData);
          sessionStorage.removeItem('pendingBooking');
          navigate(`/booking/${response.booking._id}`);
          return;
        } catch (bookingErr) {
          console.error("Pending booking failed:", bookingErr);
          const bookingData = JSON.parse(pendingBooking);
          sessionStorage.removeItem('pendingBooking');
          navigate(`/saloon/${bookingData.saloon_id}`, { 
            state: { error: bookingErr.response?.data?.message || "Failed to complete booking. Please try again." } 
          });
          return;
        }
      }

      navigate(redirectPath);
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setError("");
    try {
      await login("suchit1564@gmail.com", "asdfghjkl");
      
      const pendingBooking = sessionStorage.getItem('pendingBooking');
      if (pendingBooking) {
        try {
          const bookingData = JSON.parse(pendingBooking);
          const response = await createBooking(bookingData);
          sessionStorage.removeItem('pendingBooking');
          navigate(`/booking/${response.booking._id}`);
          return;
        } catch (bookingErr) {
          console.error("Pending booking failed:", bookingErr);
          const bookingData = JSON.parse(pendingBooking);
          sessionStorage.removeItem('pendingBooking');
          navigate(`/saloon/${bookingData.saloon_id}`, { 
            state: { error: bookingErr.response?.data?.message || "Failed to complete booking. Please try again." } 
          });
          return;
        }
      }

      navigate(redirectPath);
    } catch (err) {
      setError(err.response?.data?.message || "Guest login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen py-12 flex items-center justify-center bg-[#fdfcfb] dark:bg-[#0a0a0a] relative overflow-x-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-brand-primary/10 blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-brand-secondary/10 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 glass-card rounded-[2.5rem] relative z-10 mx-6"
      >
        {/* Toggle Switch */}
        <div className="flex bg-gray-100 dark:bg-white/5 p-1.5 rounded-2xl mb-8 relative">
          <motion.div
            animate={{ x: isLogin ? 0 : '100%' }}
            className="absolute top-1.5 left-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white dark:bg-white/10 rounded-xl shadow-sm"
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          />
          <button
            onClick={() => setIsLogin(true)}
            className={`relative flex-1 py-2.5 text-sm font-bold transition-colors ${isLogin ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`}
          >
            Sign In
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className={`relative flex-1 py-2.5 text-sm font-bold transition-colors ${!isLogin ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`}
          >
            Sign Up
          </button>
        </div>

        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-brand-primary rounded-2xl mx-auto flex items-center justify-center text-white mb-4 shadow-lg shadow-brand-primary/20">
            <Scissors size={32} />
          </div>
          <h2 className="text-3xl font-black">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
          <p className="text-gray-500 text-sm mt-2">
            {isLogin ? 'Enter your details to continue your styling journey' : 'Join the elite community of style enthusiasts'}
          </p>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-medium text-center"
          >
            {error}
          </motion.div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <AnimatePresence mode="wait">
            {!isLogin && (
              <motion.div
                key="signup-fields"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4"
              >
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    name="name"
                    type="text"
                    required
                    placeholder="Full Name"
                    className="input-field pl-12"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    name="phone"
                    type="tel"
                    required
                    placeholder="Phone Number"
                    className="input-field pl-12"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              name="email"
              type="email"
              required
              placeholder="Email Address"
              className="input-field pl-12"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              name="password"
              type="password"
              required
              placeholder="Password"
              className="input-field pl-12"
              value={formData.password}
              onChange={handleChange}
            />
          </div>

          {isLogin && (
            <div className="text-right">
              <button type="button" className="text-sm font-bold text-brand-primary hover:underline">Forgot Password?</button>
            </div>
          )}

          <button
            disabled={loading}
            className="w-full btn-primary py-4 rounded-2xl flex items-center justify-center gap-2 mt-4 text-lg font-bold disabled:opacity-70"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>
                {isLogin ? 'Sign In' : 'Create Account'}
                <ArrowRight size={20} />
              </>
            )}
          </button>
          
          {isLogin && (
            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={loading}
              className="w-full py-4 mt-3 rounded-2xl border-2 border-brand-primary/20 hover:border-brand-primary text-brand-primary bg-transparent flex items-center justify-center gap-2 text-lg font-bold transition-all active:scale-95 disabled:opacity-70"
            >
              Guest Login
            </button>
          )}
        </form>

        <div className="mt-8 pt-8 border-t border-gray-100 dark:border-white/5 text-center">
          <p className="text-sm text-gray-500">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="ml-2 font-bold text-brand-primary hover:underline"
            >
              {isLogin ? 'Join Now' : 'Log In'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;
