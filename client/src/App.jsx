// App routes.
// Division 1 will wrap these in <AuthProvider> / <ProtectedRoute> and add /login and /register.
// Division 5 will add <Navbar />, <OfflineBanner />, and the admin routes.
import { Navigate, Route, Routes } from 'react-router-dom';
import Stations from './pages/Stations.jsx';
import Bikes from './pages/Bikes.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/stations" replace />} />
      {/* Division 2 — Stations & Bike Discovery */}
      <Route path="/stations" element={<Stations />} />
      <Route path="/stations/:stationId/bikes" element={<Bikes />} />
      <Route path="/bikes/:bikeId" element={<Bikes />} />
      <Route path="*" element={<p className="page">Page not found.</p>} />
    </Routes>
  );
}
