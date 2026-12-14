
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./layouts/AdminLayout";
import PublicLayout from "./layouts/PublicLayout";
import ScrollToTop from "./components/ScrollToTop";

import AdminLogin from "./pages/AdminLogin";
import Dashboard from "./pages/Dashboard";
import Vehicles from "./pages/Vehicles";
import Trips from "./pages/Trips";
import Bookings from "./pages/Bookings";
import Customers from "./pages/Customers";
import AdminUsers from "./pages/AdminUsers";
import Settings from "./pages/Settings";
import PublicHome from "./pages/PublicHome";
import PublicVehicles from "./pages/PublicVehicles";
import PublicTrips from "./pages/PublicTrips";
import PublicContact from "./pages/PublicContact";

function PublicComingSoon({ title }) {
  return (
    <section className="public-coming-soon">
      <span className="public-eyebrow">SHIV SHAKTI TOURISM</span>
      <h1>{title}</h1>
      <p>This section is currently being developed.</p>
    </section>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />

        <Routes>
          {/* PUBLIC WEBSITE */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<PublicHome />} />
            <Route path="vehicles" element={<PublicVehicles />} />
            <Route path="trips" element={<PublicTrips />} />
            <Route path="contact" element={<PublicContact />} />
          </Route>

          {/* ADMIN LOGIN */}
          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />

          {/* PROTECTED ADMIN PANEL */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route path="dashboard" element={<Dashboard />} />
            <Route path="vehicles" element={<Vehicles />} />
            <Route path="trips" element={<Trips />} />
            <Route path="bookings" element={<Bookings />} />
            <Route path="customers" element={<Customers />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* UNKNOWN ROUTES */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
