import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSaloonDetails, getBarbersForSaloon } from '../services/saloonService';
import { createBooking } from '../services/bookingService';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, MapPin, Star, ChevronLeft, Check, Users,
  CreditCard, Wallet, ShoppingBag, ArrowRight, Loader2, Info
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SaloonDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saloon, setSaloon] = useState(null);
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [barbers, setBarbers] = useState([]);

  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedBarber, setSelectedBarber] = useState('general');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const detailsData = await getSaloonDetails(id);
        const barbersData = await getBarbersForSaloon(id);

        setSaloon(detailsData.saloon);
        setServices(detailsData.services);
        setSlots(detailsData.slots);
        setBarbers(barbersData.barbers);

        // Auto-select first open slot if available
        const firstOpen = detailsData.slots.find(s => s.status === 'open');
        if (firstOpen) setSelectedSlot(firstOpen._id);
      } catch (err) {
        console.error("Error fetching saloon details:", err);
        setError("Failed to load salon details. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const toggleService = (service) => {
    if (selectedServices.find(s => s._id === service._id)) {
      setSelectedServices(selectedServices.filter(s => s._id !== service._id));
    } else {
      setSelectedServices([...selectedServices, service]);
    }
  };

  const calculateTotal = () => {
    return selectedServices.reduce((sum, s) => sum + s.price, 0);
  };

  const calculateDuration = () => {
    return selectedServices.reduce((sum, s) => sum + s.duration, 0);
  };

  const handleBooking = async () => {
    if (selectedServices.length === 0) {
      alert("Please select at least one service");
      return;
    }

    if (!selectedSlot) {
      alert("Please select a time slot");
      return;
    }

    const slotObj = slots.find(s => s._id === selectedSlot);
    if (slotObj.status !== 'open') {
      alert("This slot is currently closed for bookings.");
      return;
    }

    let barberIdToUse = selectedBarber;
    if (selectedBarber === 'general') {
      const onDutyBarbers = barbers.filter(b => b.is_on_duty);
      if (onDutyBarbers.length === 0) {
        alert("No barbers currently on duty.");
        return;
      }
      barberIdToUse = onDutyBarbers[0]._id;
    }

    const bookingData = {
      batch_window_id: selectedSlot,
      barber_id: barberIdToUse,
      service_ids: selectedServices.map(s => s._id),
      payment_method: paymentMethod,
      amount: calculateTotal(),
      estimated_total_time: calculateDuration(),
      saloon_id: id // for redirecting back if needed
    };

    if (!user) {
      // Save pending booking
      sessionStorage.setItem('pendingBooking', JSON.stringify(bookingData));
      navigate('/auth', { state: { from: `/saloon/${id}`, message: 'Please login to confirm your booking' } });
      return;
    }

    try {
      setSubmitting(true);
      const response = await createBooking(bookingData);
      const bookingId = response.booking._id;
      navigate(`/booking/${bookingId}`);
    } catch (err) {
      console.error("Booking error:", err);
      alert(err.response?.data?.message || "Failed to create booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-brand-primary animate-spin" />
      </div>
    );
  }

  if (error || !saloon) {
    return (
      <div className="pt-32 pb-20 px-6 text-center">
        <h2 className="text-2xl font-bold mb-4">{error || "Saloon not found"}</h2>
        <button onClick={() => navigate('/')} className="btn-primary">Go Back Home</button>
      </div>
    );
  }

  const currentSlot = slots.find(s => s.status === 'open') || slots[0];

  return (
    <div className="pt-24 pb-32">
      {/* Header / Hero */}
      <div className="relative h-[40vh] md:h-[50vh] w-full overflow-hidden">
        <img
          src={saloon.imageUrl || "/images/salon1.png"}
          alt={saloon.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        <button
          onClick={() => navigate(-1)}
          className="absolute top-6 left-6 w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/40 transition-all"
        >
          <ChevronLeft size={24} />
        </button>

        <div className="absolute bottom-8 left-6 md:left-12 right-6 md:right-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-2 mb-2 text-brand-primary font-bold bg-white/10 backdrop-blur-md w-fit px-3 py-1 rounded-full text-xs">
              <Star size={14} className="fill-brand-primary" />
              <span>{saloon.avgRating?.toFixed(1) || '4.0'} ({saloon.totalRatings || 0}+ Reviews)</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-4">{saloon.name}</h1>
            <div className="flex items-center gap-4 text-white/80 text-sm">
              <div className="flex items-center gap-1.5">
                <MapPin size={16} />
                <span>{saloon.location}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock size={16} />
                <span>Open until {saloon.openingHours?.close || '9:00 PM'}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 md:px-12 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-12">
          {/* Time Slot Selection */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                <Clock size={20} />
              </div>
              <h2 className="text-2xl font-bold">Select Time Slot</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {slots.length > 0 ? slots.map((slot) => {
                const isSelected = selectedSlot === slot._id;
                const isOpen = slot.status === 'open';

                return (
                  <div
                    key={slot._id}
                    onClick={() => isOpen && setSelectedSlot(slot._id)}
                    className={`p-6 rounded-3xl border-2 transition-all relative ${!isOpen ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-white/5' : 'cursor-pointer'
                      } ${isSelected
                        ? 'border-brand-primary bg-brand-primary/5 ring-4 ring-brand-primary/10'
                        : isOpen ? 'border-white dark:border-white/5 bg-white dark:bg-white/5 hover:border-brand-primary/30' : 'border-transparent'
                      }`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-sm font-bold">
                          {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(slot.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="text-[10px] text-gray-500 uppercase font-bold mt-1">
                          {new Date(slot.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                        </p>
                      </div>
                      <span className={`text-[10px] px-2 py-1 rounded-full font-black uppercase ${isOpen ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                        }`}>
                        {slot.status}
                      </span>
                    </div>

                    <div className="flex gap-6 pt-4 border-t border-gray-100 dark:border-white/5">
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Queue</p>
                        <p className="text-lg font-black text-brand-primary">{slot.booked_minutes || 0}m</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Available</p>
                        <p className="text-lg font-black text-green-500">
                          {Math.max(0, (slot.total_capacity_minutes || 0) - (slot.booked_minutes || 0))}m
                        </p>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="absolute top-4 right-4 w-6 h-6 bg-brand-primary rounded-full flex items-center justify-center text-white">
                        <Check size={14} />
                      </div>
                    )}
                  </div>
                );
              }) : (
                <div className="col-span-full py-12 text-center glass-card rounded-3xl border-dashed">
                  <p className="text-gray-500">No slots scheduled for this salon yet.</p>
                </div>
              )}
            </div>
          </section>


          {/* Services Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                  <ShoppingBag size={20} />
                </div>
                <h2 className="text-2xl font-bold">Available Services</h2>
              </div>
              <span className="text-xs font-bold text-brand-primary bg-brand-primary/10 px-3 py-1 rounded-full">
                {services.length} SERVICES
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((service) => (
                <div
                  key={service._id}
                  onClick={() => toggleService(service)}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex justify-between items-center group ${selectedServices.find(s => s._id === service._id)
                      ? 'border-brand-primary bg-brand-primary/5 ring-4 ring-brand-primary/10'
                      : 'border-white dark:border-white/5 bg-white dark:bg-white/5 hover:border-brand-primary/30'
                    }`}
                >
                  <div className="flex-1">
                    <h3 className="font-bold mb-1 group-hover:text-brand-primary transition-colors">{service.name}</h3>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Clock size={12} /> {service.duration} mins</span>
                      <span className="w-1 h-1 rounded-full bg-gray-300" />
                      <span>Value: ₹{service.price}</span>
                      <span className="w-1 h-1 rounded-full bg-gray-300" />
                      <span className="flex items-center gap-1">
                        <Star size={12} className="text-yellow-400 fill-yellow-400" />
                        <span className="font-bold">
                          {service.total_ratings > 0
                            ? (service.sum_of_ratings / service.total_ratings).toFixed(1)
                            : "5.0"}
                        </span>
                        <span className="text-[10px] text-gray-400">({service.total_ratings || 0})</span>
                      </span>
                    </div>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${selectedServices.find(s => s._id === service._id)
                      ? 'bg-brand-primary border-brand-primary text-white scale-110'
                      : 'border-gray-300 dark:border-gray-600'
                    }`}>
                    {selectedServices.find(s => s._id === service._id) && <Check size={14} />}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Barber Selection */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                <Users size={20} />
              </div>
              <h2 className="text-2xl font-bold">Select Barber</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div
                onClick={() => setSelectedBarber('general')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${selectedBarber === 'general'
                    ? 'border-brand-primary bg-brand-primary/5 ring-4 ring-brand-primary/10'
                    : 'border-white dark:border-white/5 bg-white dark:bg-white/5 hover:border-brand-primary/30'
                  }`}
              >
                <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-white/10 flex items-center justify-center mb-3">
                  <Users size={24} className="text-gray-500" />
                </div>
                <h3 className="font-bold text-sm">General Option</h3>
                <p className="text-[10px] text-gray-500 mt-1 uppercase tracking-wider font-bold">Lowest Wait Time</p>
              </div>

              {barbers.map((barber) => (
                <div
                  key={barber._id}
                  onClick={() => barber.is_on_duty && setSelectedBarber(barber._id)}
                  className={`p-4 rounded-2xl border-2 transition-all relative ${!barber.is_on_duty ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    } ${selectedBarber === barber._id
                      ? 'border-brand-primary bg-brand-primary/5 ring-4 ring-brand-primary/10'
                      : 'border-white dark:border-white/5 bg-white dark:bg-white/5 hover:border-brand-primary/30'
                    }`}
                >
                  {!barber.is_on_duty && (
                    <span className="absolute top-2 right-2 text-[8px] bg-red-500 text-white px-1.5 py-0.5 rounded-full font-bold">OFF DUTY</span>
                  )}
                  <div className="w-12 h-12 rounded-full bg-brand-primary/10 flex items-center justify-center mb-3 text-brand-primary font-bold">
                    {barber.name.charAt(0)}
                  </div>
                  <h3 className="font-bold text-sm">{barber.name}</h3>
                  <p className="text-[10px] text-gray-500 mt-1 uppercase tracking-wider font-bold">Professional</p>
                </div>
              ))}
            </div>
          </section>

          {/* Payment Option */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                <CreditCard size={20} />
              </div>
              <h2 className="text-2xl font-bold">Payment Method</h2>
            </div>

            <div className="flex flex-col md:flex-row gap-4">
              <div
                onClick={() => setPaymentMethod('online')}
                className={`flex-1 p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${paymentMethod === 'online'
                    ? 'border-brand-primary bg-brand-primary/5 ring-4 ring-brand-primary/10'
                    : 'border-white dark:border-white/5 bg-white dark:bg-white/5 hover:border-brand-primary/30'
                  }`}
              >
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h3 className="font-bold">Online Payment</h3>
                  <p className="text-xs text-gray-500">Pay now via card/UPI</p>
                </div>
                {paymentMethod === 'online' && <div className="ml-auto w-4 h-4 bg-brand-primary rounded-full" />}
              </div>

              <div
                onClick={() => setPaymentMethod('cash')}
                className={`flex-1 p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${paymentMethod === 'cash'
                    ? 'border-brand-primary bg-brand-primary/5 ring-4 ring-brand-primary/10'
                    : 'border-white dark:border-white/5 bg-white dark:bg-white/5 hover:border-brand-primary/30'
                  }`}
              >
                <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
                  <Wallet size={20} />
                </div>
                <div>
                  <h3 className="font-bold">Pay at Salon</h3>
                  <p className="text-xs text-gray-500">Cash or card at venue</p>
                </div>
                {paymentMethod === 'cash' && <div className="ml-auto w-4 h-4 bg-brand-primary rounded-full" />}
              </div>
            </div>
          </section>
        </div>

        {/* Summary Sidebar */}
        <div className="lg:sticky lg:top-28 h-fit">
          <div className="glass-card rounded-3xl p-8 shadow-2xl border-brand-primary/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />

            <h2 className="text-2xl font-black mb-6">Booking Summary</h2>

            <div className="space-y-4 mb-8">
              {selectedServices.length > 0 ? (
                selectedServices.map(service => (
                  <div key={service._id} className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-sm">{service.name}</p>
                      <p className="text-[10px] text-gray-500">{service.duration} mins</p>
                    </div>
                    <p className="font-bold text-sm">₹{service.price}</p>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center border-2 border-dashed border-gray-200 dark:border-white/10 rounded-2xl">
                  <p className="text-gray-400 text-sm">No services selected</p>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-gray-100 dark:border-white/10 space-y-3 mb-8">
              <div className="flex justify-between text-sm text-gray-500">
                <span>Subtotal</span>
                <span>₹{calculateTotal()}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-500">
                <span>Service Fee</span>
                <span>₹2.00</span>
              </div>
              <div className="flex justify-between items-center pt-3 mt-3 border-t border-gray-100 dark:border-white/10">
                <span className="font-black text-lg">Total Amount</span>
                <span className="font-black text-2xl text-brand-primary">₹{calculateTotal() > 0 ? calculateTotal() + 2 : 0}</span>
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-500/10 p-4 rounded-2xl flex items-start gap-3 mb-8">
              <Info size={16} className="text-blue-500 mt-0.5" />
              <p className="text-[10px] text-blue-600 dark:text-blue-400 leading-relaxed">
                By clicking continue, you agree to our terms of service and cancellation policy.
              </p>
            </div>

            <button
              onClick={handleBooking}
              disabled={selectedServices.length === 0 || submitting}
              className={`w-full py-5 rounded-2xl font-black text-white flex items-center justify-center gap-3 transition-all shadow-xl shadow-brand-primary/20 ${selectedServices.length === 0 || submitting
                  ? 'bg-gray-300 cursor-not-allowed'
                  : 'bg-brand-primary hover:scale-[1.02] active:scale-[0.98]'
                }`}
            >
              {submitting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <>
                  <span>CONTINUE</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaloonDetailsPage;
