import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { SearchProvider } from './context/SearchContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';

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
      <SearchProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/auth" element={<AuthPage />} />
            </Routes>
          </Layout>
        </Router>
      </SearchProvider>
    </ThemeProvider>
  );
}

export default App;
