import React, { useState } from 'react';
import { Search, Moon, Sun, Scissors, User, ShoppingBag } from 'lucide-react';

import { useTheme } from '../context/ThemeContext';
import { useSearch } from '../context/SearchContext';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const Navbar = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  const { searchQuery, setSearchQuery } = useSearch();
  const { user } = useAuth();
  const [searchFocused, setSearchFocused] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass h-20 px-6 md:px-12 flex items-center justify-between">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-2 cursor-pointer group">
        <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white group-hover:rotate-12 transition-transform shadow-lg shadow-brand-primary/20">
          <Scissors size={24} />
        </div>
        <span className="text-xl font-bold tracking-tight hidden sm:block">NextCut</span>
      </Link>

      {/* Search Bar */}
      <div className={`relative flex-1 max-w-md mx-8 transition-all duration-300 ${searchFocused ? 'scale-105' : ''}`}>
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
        <input
          type="text"
          placeholder="Search for salons, services..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-12 pr-4 py-2.5 rounded-2xl bg-gray-100 dark:bg-white/10 focus:bg-white dark:focus:bg-white/20 outline-none border border-transparent focus:border-brand-primary/50 transition-all text-sm shadow-inner"
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
      </div>

      {/* Right Side */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={isDarkMode ? 'dark' : 'light'}
              initial={{ opacity: 0, rotate: -45 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: 45 }}
              transition={{ duration: 0.2 }}
            >
              {isDarkMode ? <Sun size={20} className="text-brand-primary" /> : <Moon size={20} />}
            </motion.div>
          </AnimatePresence>
        </button>

        {user && (
          <Link
            to="/bookings"
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-gray-200 dark:hover:bg-white/10 transition-colors group"
          >
            <ShoppingBag size={20} className="text-gray-500 group-hover:text-brand-primary transition-colors" />
          </Link>
        )}


        {user ? (
          <Link
            to="/profile"
            className="w-10 h-10 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary hover:bg-brand-primary/20 transition-all border border-brand-primary/20"
          >
            <User size={20} />
          </Link>
        ) : (
          <Link
            to="/auth"
            className="btn-primary flex items-center gap-2"
          >
            <span className="hidden sm:inline">Sign</span>
            <span className="sm:hidden">In</span>
          </Link>
        )}
      </div>

    </nav>
  );
};

export default Navbar;
