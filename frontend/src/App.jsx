import { NavLink, Route, Routes } from "react-router-dom";
import HomePage from "./customers/HomePage";
import BarberBookingsPage from "./barbers/BarberBookingsPage";
import OwnerDashboardPage from "./owners/OwnerDashboardPage";

function App() {
  return (
    <main className="app-shell">
      <header className="site-header">
        <div>
          <p className="eyebrow">NextCut</p>
          <h1>Find saloons, manage queues, and run the shop.</h1>
          <p className="header-copy">
            The frontend is now split into customer, barber, and owner sections,
            with a searchable home page and a dedicated barber bookings screen.
          </p>
        </div>

        <nav className="site-nav" aria-label="Primary">
          <NavLink
            to="/"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            end
          >
            Home
          </NavLink>
          <NavLink
            to="/barbers"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Barber
          </NavLink>
          <NavLink
            to="/owners"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Owner
          </NavLink>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/barbers" element={<BarberBookingsPage />} />
        <Route path="/owners" element={<OwnerDashboardPage />} />
      </Routes>
    </main>
  );
}

export default App;
