import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { SearchProvider } from './context/SearchContext';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import SaloonDetailsPage from './pages/SaloonDetailsPage';
import LiveBookingPage from './pages/LiveBookingPage';
import MyBookingsPage from './pages/MyBookingsPage';
import PrivacySecurityPage from './pages/PrivacySecurityPage';
import SettingsPage from './pages/SettingsPage';



const Layout = ({ children }) => {
  const location = useLocation();
  const showNavbar = location.pathname !== '/auth';

  return (
    <div className="min-h-screen bg-[#fdfcfb] dark:bg-[#0a0a0a] text-[#121212] dark:text-[#fdfcfb] transition-colors duration-300">
      {showNavbar && <Navbar />}
      <main>
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SearchProvider>
          <Router>
            <Layout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/saloon/:id" element={<SaloonDetailsPage />} />
                <Route path="/booking/:id" element={<LiveBookingPage />} />
                <Route path="/bookings" element={<MyBookingsPage />} />
                <Route path="/privacy-security" element={<PrivacySecurityPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>


            </Layout>
          </Router>
        </SearchProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
