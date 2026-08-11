import React, { useState, useEffect } from 'react';
import SalonCard from '../components/SalonCard';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Sparkles } from 'lucide-react';
import { useSearch } from '../context/SearchContext';
import { useAuth } from '../context/AuthContext';
import { getRecommendedSaloons, getSaloons } from '../services/saloonService';

const MOCK_FALLBACK = [
  {
    id: 1,
    name: "Elite Studio & Spa",
    image: "/images/salon1.png",
    rating: 4.9,
    address: "123 Platinum Ave, Downtown",
    distance: 0.8,
    closingTime: "9:00 PM",
    startingPrice: 45,
    featured: true
  },
  {
    id: 2,
    name: "Classic Grooming Co.",
    image: "/images/salon2.png",
    rating: 4.7,
    address: "45 Heritage Blvd, Midtown",
    distance: 1.2,
    closingTime: "8:30 PM",
    startingPrice: 30,
    featured: false
  },
  {
    id: 3,
    name: "Azure Beauty Lounge",
    image: "/images/salon3.png",
    rating: 4.8,
    address: "88 Serenity Lane, Uptown",
    distance: 2.1,
    closingTime: "10:00 PM",
    startingPrice: 55,
    featured: false
  }
];

const HomePage = () => {
  const [saloons, setSaloons] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [userLocation] = useState("San Francisco, CA");
  const [loading, setLoading] = useState(true);
  const { searchQuery } = useSearch();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    const fetchSaloons = async () => {
      try {
        const data = await getSaloons();
        if (data && data.length > 0) {
          const mappedSaloons = data.map(s => ({
            id: s._id,
            name: s.name,
            image: s.imageUrl || "/images/salon1.png",
            avgRating: s.avgRating,
            totalRatings: s.totalRatings,
            address: s.location || "Nearby",
            distance: (Math.random() * 5).toFixed(1),
            closingTime: s.openingHours?.close || "9:00 PM",
            startingPrice: 30,
            featured: s.slotSummary?.timing_state === "active"
          }));
          setSaloons(mappedSaloons);
        } else {
          setSaloons(MOCK_FALLBACK);
        }

      } catch (error) {
        console.error("Failed to fetch saloons:", error);
        setSaloons(MOCK_FALLBACK);
      } finally {
        setLoading(false);
      }
    };

    fetchSaloons();
  }, []);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      return;
    }

    const fetchRecommendations = async () => {
      try {
        const recommendedData = await getRecommendedSaloons({ limit: 3 });
        const mappedRecommendations = (recommendedData?.recommendations || []).map((item) => ({
          id: item.bestSaloon._id,
          name: item.bestSaloon.name,
          image: item.bestSaloon.imageUrl || "/images/salon2.png",
          avgRating: item.bestSaloon.avgRating,
          totalRatings: item.bestSaloon.totalRatings,
          address: item.bestSaloon.location || "Nearby",
          distance: (Math.random() * 5).toFixed(1),
          closingTime: item.bestSaloon.openingHours?.close || "9:00 PM",
          startingPrice: item.matchingService?.price || 30,
          featured: true,
          recommendedService: item.service?.name,
          recommendationReason: item.reason,
        }));

        setRecommendations(mappedRecommendations);
      } catch {
        setRecommendations([]);
      }
    };

    fetchRecommendations();
  }, [authLoading, user]);

  const filteredSalons = saloons.filter(salon => 
    salon.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    salon.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="pt-28 pb-20 px-6 md:px-12 max-w-7xl mx-auto">
      {/* Hero Section */}
      <section className="mb-16">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 text-brand-primary font-bold mb-4"
        >
          <Navigation size={18} />
          <span>PRECISION & STYLE</span>
        </motion.div>
        
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-5xl md:text-7xl font-black mb-8 leading-tight"
        >
          Smart Grooming <br />
          <span className="text-brand-secondary">Perfected.</span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-3 p-4 glass rounded-2xl w-fit"
        >
          <div className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary">
            <MapPin size={20} />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">YOUR CURRENT LOCATION</p>
            <p className="font-bold text-brand-secondary">{loading ? "Detecting location..." : userLocation}</p>
          </div>
        </motion.div>
      </section>

      {/* Salons Grid */}
      <section>
        {user && recommendations.length > 0 && (
          <div className="mb-14">
            <div className="flex items-end justify-between mb-8">
              <div>
                <div className="flex items-center gap-2 text-brand-primary font-bold text-sm mb-2">
                  <Sparkles size={16} />
                  <span>BASED ON YOUR BOOKINGS</span>
                </div>
                <h2 className="text-3xl font-bold mb-2">Recommended for You</h2>
                <p className="text-gray-500">Best salons for services you already like</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {recommendations.map((salon) => (
                <SalonCard key={`${salon.id}-${salon.recommendedService}`} salon={salon} />
              ))}
            </div>
          </div>
        )}

        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">Nearby Salons</h2>
            <p className="text-gray-500">Hand-picked salons for premium service</p>
          </div>
          <button className="text-brand-primary font-bold text-sm hover:underline">View All</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredSalons.length > 0 ? (
            filteredSalons.map((salon) => (
              <SalonCard key={salon.id} salon={salon} />
            ))
          ) : (
            <div className="col-span-full py-20 text-center">
              <p className="text-xl font-bold mb-2">No salons found</p>
              <p className="text-gray-500">Try searching for something else</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
