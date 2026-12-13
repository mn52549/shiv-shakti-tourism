
import { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import api from "../services/api";

export default function PublicNavbar() {
  const [branding, setBranding] = useState({
    company_name: "Shiv Shakti Tourism",
    logo_url: "/images/logo.png",
  });

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    async function fetchBranding() {
      try {
        const response = await api.get("/public/branding");

        if (response.data.success) {
          setBranding((previous) => ({
            ...previous,
            ...response.data.branding,
            logo_url:
              response.data.branding.logo_url || previous.logo_url,
          }));
        }
      } catch (error) {
        console.error("Branding load failed:", error);
      }
    }

    fetchBranding();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Vehicles", path: "/vehicles" },
    { name: "Trips", path: "/trips" },
    { name: "Contact", path: "/contact" },
  ];

  return (
    <header className="public-navbar">
      <div className="public-navbar-inner">

        <Link to="/" className="public-brand" onClick={closeMenu}>
          <img
            src={branding.logo_url}
            alt={branding.company_name}
            className="public-brand-logo"
          />

          <span className="public-brand-name">
            {branding.company_name}
          </span>
        </Link>

        <nav className={`public-nav-links ${menuOpen ? "public-nav-open" : ""}`}>
          {navLinks.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              onClick={closeMenu}
              className={({ isActive }) =>
                `public-nav-link ${isActive ? "public-nav-active" : ""}`
              }
            >
              {item.name}
            </NavLink>
          ))}

          <Link
            to="/contact"
            className="public-nav-cta"
            onClick={closeMenu}
          >
            Plan Your Trip
            <ArrowUpRight size={17} />
          </Link>
        </nav>

        <button
          type="button"
          className="public-mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>

      </div>
    </header>
  );
}
