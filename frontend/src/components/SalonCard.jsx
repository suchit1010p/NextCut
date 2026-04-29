import React from 'react';
import { Star, MapPin, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const SalonCard = ({ salon }) => {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -10 }}
      onClick={() => navigate(`/saloon/${salon.id}`)}
      className="glass-card rounded-3xl overflow-hidden group cursor-pointer"
    >
      <div className="relative h-48 sm:h-56 overflow-hidden">
        <img
          src={salon.image}
          alt={salon.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute top-4 right-4 bg-white/90 dark:bg-slate-800/90 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-sm">
          <Star size={14} className="fill-brand-primary text-brand-primary" />
          <span>{salon.avgRating?.toFixed(1) || '4.0'}</span>
          {salon.totalRatings > 0 && <span className="text-gray-400 font-normal ml-0.5">({salon.totalRatings})</span>}
        </div>
        {salon.featured && (
          <div className="absolute top-4 left-4 bg-brand-secondary text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg shadow-brand-secondary/20">
            {salon.recommendedService ? "Recommended" : "Premium"}
          </div>
        )}
      </div>

      <div className="p-6">
        <h3 className="text-xl font-bold mb-2 group-hover:text-brand-primary transition-colors">{salon.name}</h3>
        {salon.recommendedService && (
          <div className="mb-3 rounded-xl bg-brand-primary/10 px-3 py-2 text-xs font-semibold text-brand-primary">
            Best for {salon.recommendedService}
          </div>
        )}
        
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
          <MapPin size={14} />
          <span className="truncate flex-1">{salon.address}</span>
          <span className="text-brand-secondary font-medium ml-auto whitespace-nowrap">{salon.distance} km</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium py-3 border-t border-white/10">
          <div className="flex items-center gap-1">
            <Clock size={14} />
            <span>Open until {salon.closingTime}</span>
          </div>
          <div className="ml-auto text-brand-primary font-bold">
            Starts at Rs. {salon.startingPrice}
          </div>
        </div>

        <button className="w-full mt-4 py-3 rounded-xl bg-brand-primary text-white font-bold text-sm opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all shadow-lg shadow-brand-primary/30">
          Book Appointment
        </button>
      </div>
    </motion.div>
  );
};

export default SalonCard;
