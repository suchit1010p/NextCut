import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCustomerBookings } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { 
  Calendar, Clock, MapPin, ChevronRight, 
  Scissors, AlertCircle, Loader2, Filter
} from 'lucide-react';

const MyBookingsPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all, upcoming, completed

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { state: { from: '/bookings' } });
    }
  }, [user, authLoading, navigate]);

  const fetchBookings = async () => {
    if (!user) {
      return;
    }

    try {
      const response = await getCustomerBookings();
      setBookings(response.bookings);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      if (err.response?.status === 401) {
        navigate('/auth', { state: { from: '/bookings' } });
      } else {
        setError("Failed to load your bookings.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      return;
    }

    fetchBookings();
  }, [authLoading, user]);

  const filteredBookings = bookings.filter(b => {
    if (filter === 'all') return true;
    if (filter === 'upcoming') return ['scheduled', 'in_progress'].includes(b.status);
    if (filter === 'completed') return b.status === 'completed';
    return true;
  });

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdfcfb] dark:bg-[#0a0a0a]">
        <Loader2 className="w-12 h-12 text-brand-primary animate-spin mb-4" />
        <p className="text-gray-500 font-medium">Loading your appointments...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#fdfcfb] dark:bg-[#0a0a0a] pt-24 pb-20 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black mb-2">My Bookings</h1>
            <p className="text-gray-500">View and manage your hair appointments</p>
          </div>

          <div className="flex items-center gap-2 bg-white dark:bg-white/5 p-1 rounded-2xl border border-gray-100 dark:border-white/10">
            {['all', 'upcoming', 'completed'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  filter === f 
                    ? 'bg-brand-primary text-white shadow-lg shadow-brand-primary/20' 
                    : 'text-gray-500 hover:text-brand-primary'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="glass-card p-12 text-center rounded-3xl">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <p className="text-gray-500 font-bold">{error}</p>
            <button onClick={fetchBookings} className="btn-primary mt-6">Try Again</button>
          </div>
        ) : filteredBookings.length > 0 ? (
          <div className="space-y-6">
            {filteredBookings.map((booking, index) => (
              <motion.div
                key={booking._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => navigate(`/booking/${booking._id}`)}
                className="glass-card rounded-3xl p-6 md:p-8 flex flex-col md:flex-row gap-6 cursor-pointer hover:border-brand-primary/30 transition-all group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl group-hover:bg-brand-primary/10 transition-all" />
                
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      booking.status === 'completed' 
                        ? 'bg-green-500/10 text-green-500' 
                        : booking.status === 'cancelled'
                        ? 'bg-red-500/10 text-red-500'
                        : 'bg-brand-primary/10 text-brand-primary'
                    }`}>
                      {booking.status.replace('_', ' ')}
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="text-xs text-gray-400 font-bold">
                      {new Date(booking.booked_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>

                  <h2 className="text-2xl font-black mb-4 group-hover:text-brand-primary transition-colors">
                    {booking.batch_window_id?.saloon_id?.name}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8">
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                      <MapPin size={16} />
                      <span className="truncate">{booking.batch_window_id?.saloon_id?.location}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                      <Clock size={16} />
                      <span>{new Date(booking.batch_window_id?.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                      <Scissors size={16} />
                      <span className="truncate">{booking.service_ids?.map(s => s.name).join(', ')}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                      <Calendar size={16} />
                      <span>Barber: {booking.barber_id?.name || 'Any'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-row md:flex-col justify-between items-center md:items-end border-t md:border-t-0 md:border-l border-gray-100 dark:border-white/10 pt-6 md:pt-0 md:pl-8">
                  <div className="text-left md:text-right">
                    <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Total Paid</p>
                    <p className="text-3xl font-black text-brand-primary">₹{booking.amount}</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-white/5 flex items-center justify-center text-gray-400 group-hover:bg-brand-primary group-hover:text-white transition-all shadow-sm">
                    <ChevronRight size={24} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="glass-card p-20 text-center rounded-[40px] border-dashed">
            <div className="w-24 h-24 rounded-full bg-gray-50 dark:bg-white/5 flex items-center justify-center mx-auto mb-8">
              <Calendar size={48} className="text-gray-300" />
            </div>
            <h3 className="text-2xl font-black mb-4">No appointments found</h3>
            <p className="text-gray-500 mb-10 max-w-sm mx-auto">You haven't booked any services yet. Find a salon nearby and book your first appointment!</p>
            <button onClick={() => navigate('/')} className="btn-primary">Find Salons</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookingsPage;
