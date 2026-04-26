import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Phone, Calendar, LogOut, ChevronRight, Settings, Bell, Shield, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const ProfilePage = () => {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth', { state: { from: '/profile' } });
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-brand-primary animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const menuItems = [
    { icon: <Calendar size={20} />, label: 'My Bookings', count: 3 },
    { icon: <Bell size={20} />, label: 'Notifications', count: 0 },
    { icon: <Shield size={20} />, label: 'Privacy & Security' },
    { icon: <Settings size={20} />, label: 'Settings' },
  ];

  return (
    <div className="pt-32 pb-20 px-6 md:px-12 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-3xl p-8 mb-8"
      >
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="relative">
            <div className="w-32 h-32 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary border-4 border-white dark:border-slate-800 shadow-xl overflow-hidden">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <User size={64} />
              )}
            </div>
            <div className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center border-2 border-white dark:border-slate-800 shadow-lg cursor-pointer">
              <Settings size={14} />
            </div>
          </div>

          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-black mb-2">{user.name}</h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-4 text-gray-500 dark:text-gray-400">
              <div className="flex items-center gap-1.5 text-sm">
                <Mail size={16} />
                <span>{user.email}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <Phone size={16} />
                <span>{user.phone || '+1 234 567 890'}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-500 font-bold hover:bg-red-100 dark:hover:bg-red-500/20 transition-all border border-red-100 dark:border-red-500/20"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {menuItems.map((item, index) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass-card rounded-2xl p-6 flex items-center gap-4 cursor-pointer group hover:border-brand-primary/30 transition-all"
          >
            <div className="w-12 h-12 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary group-hover:scale-110 transition-transform">
              {item.icon}
            </div>
            <div className="flex-1">
              <h3 className="font-bold">{item.label}</h3>
              {item.count !== undefined && (
                <p className="text-xs text-gray-500">{item.count} active items</p>
              )}
            </div>
            <ChevronRight size={20} className="text-gray-400 group-hover:translate-x-1 transition-transform" />
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default ProfilePage;
