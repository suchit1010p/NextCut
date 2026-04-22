import React from 'react';
import { Star, MapPin, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

const SalonCard = ({ salon }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -10 }}
      className="glass-card rounded-3xl overflow-hidden group cursor-pointer"
    >
      <div className="relative h-48 sm:h-56 overflow-hidden">
        <img
          src={salon.image}
          alt={salon.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute top-4 right-4 bg-white/90 dark:bg-black/80 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
          <Star size={14} className="fill-brand-gold text-brand-gold" />
          <span>{salon.rating}</span>
        </div>
        {salon.featured && (
          <div className="absolute top-4 left-4 bg-brand-gold text-white px-3 py-1 rounded-full text-xs font-bold">
            Featured
          </div>
        )}
      </div>

      <div className="p-6">
        <h3 className="text-xl font-bold mb-2 group-hover:text-brand-gold transition-colors">{salon.name}</h3>
        
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
          <MapPin size={14} />
          <span>{salon.address}</span>
          <span className="text-brand-gold font-medium ml-auto">{salon.distance} km</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium py-3 border-t border-white/10">
          <div className="flex items-center gap-1">
            <Clock size={14} />
            <span>Open until {salon.closingTime}</span>
          </div>
          <div className="ml-auto text-brand-gold">
            Starts at ${salon.startingPrice}
          </div>
        </div>

        <button className="w-full mt-4 py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold text-sm opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all">
          Book Appointment
        </button>
      </div>
    </motion.div>
  );
};

export default SalonCard;
