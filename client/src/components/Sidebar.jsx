
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  CarFront,
  Map,
  CalendarDays,
  Users,
  ShieldCheck,
  Settings,
  LogOut,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const links = [
  { name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Vehicles", path: "/admin/vehicles", icon: CarFront },
  { name: "River Trips", path: "/admin/trips", icon: Map },
  { name: "Bookings", path: "/admin/bookings", icon: CalendarDays },
  { name: "Customers", path: "/admin/customers", icon: Users },
  { name: "Admin Users", path: "/admin/users", icon: ShieldCheck },
  { name: "Settings", path: "/admin/settings", icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { logout } = useAuth();

  const [logoUrl, setLogoUrl] = useState("/images/logo.png");

  useEffect(() => {
    const fetchLogo = async () => {
      try {
        const response = await api.get("/admin/settings");

        const savedLogo = response.data?.settings?.logo_url;

        if (savedLogo) {
          setLogoUrl(savedLogo);
        }
      } catch (error) {
        console.error("Failed to load company logo:", error);
      }
    };

    fetchLogo();
  }, []);

  return (
    <>
      {open && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
        />
      )}

      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>

        <div className="sidebar-logo">
          <img
            src={logoUrl}
            alt="Shiv Shakti Tourism"
          />

          <button
            type="button"
            className="sidebar-close"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-section">
          MANAGEMENT
        </div>

        <nav className="sidebar-nav">
          {links.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="logout-button"
            onClick={logout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>

      </aside>
    </>
  );
}
