import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import SaloonPage from './pages/Saloon';
import BarbersPage from './pages/Barbers';
import CustomersPage from './pages/Customers';
import BarberDashboard from './pages/BarberDashboard';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import './index.css';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, role, loading } = useAuth();
  
  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    // Redirect based on role if they try to access an unauthorized page
    return role === 'barber' ? <Navigate to="/barber-dashboard" /> : <Navigate to="/" />;
  }

  return children;
};


const AppContent = () => {
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';
  const { user } = useAuth();

  return (
    <>
      {!isLoginPage && user && <Navbar />}
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Owner Routes */}
          <Route path="/" element={<ProtectedRoute allowedRoles={['owner']}><Dashboard /></ProtectedRoute>} />
          <Route path="/saloon" element={<ProtectedRoute allowedRoles={['owner']}><SaloonPage /></ProtectedRoute>} />
          <Route path="/barbers" element={<ProtectedRoute allowedRoles={['owner']}><BarbersPage /></ProtectedRoute>} />
          <Route path="/customers" element={<ProtectedRoute allowedRoles={['owner']}><CustomersPage /></ProtectedRoute>} />
          
          {/* Barber Routes */}
          <Route path="/barber-dashboard" element={<ProtectedRoute allowedRoles={['barber']}><BarberDashboard /></ProtectedRoute>} />
          
          <Route path="*" element={<Navigate to={user?.role === 'barber' ? '/barber-dashboard' : '/'} />} />
        </Routes>

      </main>
    </>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
