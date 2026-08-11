import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, MapPin, Users, CheckCircle2,
  ArrowLeft, RefreshCcw, Scissors, AlertCircle, Loader2, Star, Send, XCircle
} from 'lucide-react';
import { getBookingLiveStatus, rateBookingServices, cancelBooking } from '../services/bookingService';

const LiveBookingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [ratings, setRatings] = useState({});
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth', { state: { from: `/booking/${id}` } });
    }
  }, [user, authLoading, navigate, id]);

  const fetchLiveStatus = async (isManual = false) => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      if (isManual) setRefreshing(true);
      const response = await getBookingLiveStatus(id);
      setData(response);
    } catch (err) {
      console.error("Error fetching live status:", err);
      if (err.response?.status === 401) {
        navigate('/auth', { state: { from: `/booking/${id}` } });
      } else {
        setError("Failed to fetch live queue status.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (authLoading) {
      return undefined;
    }

    if (!user) {
      return undefined;
    }

    fetchLiveStatus();
    // Auto refresh every 30 seconds
    const interval = setInterval(() => fetchLiveStatus(), 30000);
    return () => clearInterval(interval);
  }, [id, authLoading, user]);

  const handleRatingChange = (serviceId, value) => {
    setRatings(prev => ({ ...prev, [serviceId]: value }));
  };

  const submitRatings = async () => {
    if (!booking || !booking.service_ids) return;

    const ratingsArray = booking.service_ids.map(service => ({
      serviceId: service._id,
      rating: ratings[service._id] || 0
    }));

    if (ratingsArray.some(r => r.rating === 0)) {
      alert("Please rate all services");
      return;
    }

    setIsSubmittingRating(true);
    try {
      await rateBookingServices(id, ratingsArray);
      setRatingSubmitted(true);
      fetchLiveStatus();
    } catch (err) {
      console.error("Rating error:", err);
      alert(err.response?.data?.message || "Failed to submit ratings");
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!window.confirm("Are you sure you want to cancel this booking? This action cannot be undone.")) {
      return;
    }

    setIsCancelling(true);
    try {
      await cancelBooking(id);
      fetchLiveStatus();
    } catch (err) {
      console.error("Cancellation error:", err);
      alert(err.response?.data?.message || "Failed to cancel booking");
    } finally {
      setIsCancelling(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#fdfcfb] dark:bg-[#0a0a0a]">
        <Loader2 className="w-12 h-12 text-brand-primary animate-spin mb-4" />
        <p className="text-gray-500 font-medium">Connecting to live queue...</p>
      </div>
    );
  }

  if (!user) return null;

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-bold mb-4">{error || "Booking not found"}</h2>
        <button onClick={() => navigate(-1)} className="btn-primary">Go Back</button>
      </div>
    );
  }

  const { booking, liveStatus } = data;
  const isFinished = booking.status === 'completed';
  const isCancelled = booking.status === 'cancelled';

  return (
    <div className="min-h-screen bg-[#fdfcfb] dark:bg-[#0a0a0a] pt-24 pb-20 px-6">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/bookings')}
          className="flex items-center gap-2 text-gray-500 hover:text-brand-primary transition-colors mb-8 group"
        >
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-bold">My Bookings</span>
        </button>

        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-4xl font-black mb-2">Live Tracking</h1>
            <p className="text-gray-500">Stay updated on your position in the queue</p>
          </div>
          <button
            onClick={() => fetchLiveStatus(true)}
            disabled={refreshing}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 font-bold text-sm shadow-sm hover:shadow-md transition-all ${refreshing ? 'opacity-50' : ''}`}
          >
            <RefreshCcw size={16} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Updating...' : 'Refresh'}</span>
          </button>
        </div>

        {/* Main Status Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-[40px] p-8 md:p-12 shadow-2xl relative overflow-hidden mb-8 border-brand-primary/10"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />

          <div className="relative z-10 text-center">
            {isFinished ? (
              <div className="py-12">
                <div className="w-24 h-24 rounded-full bg-green-500/10 flex items-center justify-center text-green-500 mx-auto mb-6">
                  <CheckCircle2 size={48} />
                </div>
                <h2 className="text-3xl font-black mb-2">Service Completed!</h2>
                <p className="text-gray-500 mb-8">We hope you enjoyed your visit at {booking.batch_window_id?.saloon_id?.name}</p>

                {!booking.is_rated && !ratingSubmitted ? (
                  <div className="mt-8 p-6 bg-white dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/10 max-w-md mx-auto">
                    <h3 className="text-lg font-bold mb-4">Rate your services</h3>
                    <div className="space-y-6">
                      {booking.service_ids?.map(service => (
                        <div key={service._id} className="text-left">
                          <p className="text-sm font-bold mb-2">{service.name}</p>
                          <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map(star => (
                              <button
                                key={star}
                                onClick={() => handleRatingChange(service._id, star)}
                                className={`p-1 transition-all ${(ratings[service._id] || 0) >= star ? 'text-yellow-400 scale-110' : 'text-gray-300'}`}
                              >
                                <Star size={24} fill={(ratings[service._id] || 0) >= star ? 'currentColor' : 'none'} />
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={submitRatings}
                      disabled={isSubmittingRating || Object.keys(ratings).length < (booking.service_ids?.length || 0)}
                      className="w-full mt-8 py-4 bg-brand-primary text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-brand-primary/20"
                    >
                      {isSubmittingRating ? <Loader2 className="animate-spin" size={20} /> : <><Send size={18} /> Submit Feedback</>}
                    </button>
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-8 p-6 bg-green-500/10 text-green-600 rounded-3xl border border-green-500/20 max-w-md mx-auto flex items-center justify-center gap-3"
                  >
                    <CheckCircle2 size={20} />
                    <p className="font-bold">Thank you for your feedback!</p>
                  </motion.div>
                )}
              </div>
            ) : isCancelled ? (
              <div className="py-12">
                <div className="w-24 h-24 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 mx-auto mb-6">
                  <XCircle size={48} />
                </div>
                <h2 className="text-3xl font-black mb-2">Booking Cancelled</h2>
                <p className="text-gray-500">This booking has been cancelled.</p>
              </div>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-primary/10 text-brand-primary text-xs font-black uppercase mb-8">
                  <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
                  <span>Live Queue</span>
                </div>

                <div className="mb-12">
                  <p className="text-gray-500 font-bold uppercase tracking-widest text-xs mb-4">Your Position</p>
                  <div className="relative inline-block">
                    <span className="text-9xl font-black text-brand-primary tabular-nums">
                      {liveStatus.currentPosition}
                    </span>
                    {liveStatus.isCurrentlyServing && (
                      <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="absolute -top-4 -right-4 bg-green-500 text-white text-[10px] px-3 py-1 rounded-full font-black uppercase shadow-lg"
                      >
                        You're Next!
                      </motion.div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                  <div className="bg-gray-50 dark:bg-white/5 p-6 rounded-3xl text-center">
                    <p className="text-xs text-gray-400 font-bold uppercase mb-2">Ahead of you</p>
                    <p className="text-2xl font-black">{liveStatus.customersAhead} {liveStatus.customersAhead === 1 ? 'Person' : 'People'}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-white/5 p-6 rounded-3xl text-center">
                    <p className="text-xs text-gray-400 font-bold uppercase mb-2">Est. Wait Time</p>
                    <p className="text-2xl font-black text-brand-primary">~{liveStatus.estimatedWaitTime}m</p>
                  </div>
                </div>

                {booking.status === 'scheduled' && (
                  <div className="mt-12">
                    <button
                      onClick={handleCancelBooking}
                      disabled={isCancelling}
                      className="text-red-500/60 hover:text-red-500 font-bold text-xs uppercase tracking-widest flex items-center gap-2 mx-auto transition-colors disabled:opacity-50"
                    >
                      {isCancelling ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                      Cancel Booking
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>

        {/* Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card rounded-3xl p-8"
          >
            <h3 className="text-lg font-black mb-6">Booking Details</h3>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center justify-center text-gray-400">
                  <Scissors size={18} />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Barber</p>
                  <p className="font-bold">{booking.barber_id?.name || 'Any Available'}</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center justify-center text-gray-400">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Time Slot</p>
                  <p className="font-bold">
                    {new Date(booking.batch_window_id?.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(booking.batch_window_id?.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center justify-center text-gray-400">
                  <MapPin size={18} />
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Location</p>
                  <p className="font-bold">{booking.batch_window_id?.saloon_id?.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{booking.batch_window_id?.saloon_id?.location}</p>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card rounded-3xl p-8"
          >
            <h3 className="text-lg font-black mb-6">Services</h3>
            <div className="space-y-4">
              {booking.service_ids?.map(service => (
                <div key={service._id} className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-brand-primary" />
                    <span className="font-bold text-sm">{service.name}</span>
                  </div>
                  <span className="text-xs text-gray-500 font-medium">{service.duration}m</span>
                </div>
              ))}
              <div className="pt-4 border-t border-gray-100 dark:border-white/10 mt-4 flex justify-between items-center">
                <span className="text-gray-400 font-bold text-xs uppercase">Total Paid</span>
                <span className="text-xl font-black text-brand-primary">₹{booking.amount}</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Footer Info */}
        <div className="mt-12 text-center">
          <p className="text-xs text-gray-400 leading-relaxed max-w-sm mx-auto">
            Please arrive at the salon at least 5 minutes before your estimated time.
            Queue positions may shift slightly as services are completed.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LiveBookingPage;
