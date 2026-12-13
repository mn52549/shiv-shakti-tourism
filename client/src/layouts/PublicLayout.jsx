
import { useEffect, useState } from "react";
import { Outlet, Link } from "react-router-dom";
import {
  MapPin,
  Phone,
  Mail,
  ArrowUpRight,
  MessageCircle,
} from "lucide-react";

import PublicNavbar from "../components/PublicNavbar";
import api from "../services/api";

export default function PublicLayout() {
  const [branding, setBranding] = useState({});

  useEffect(() => {
    async function loadBranding() {
      try {
        const response = await api.get("/public/branding");
        setBranding(response.data.branding || {});
      } catch (error) {
        console.error("Unable to load footer branding:", error);
      }
    }

    loadBranding();
  }, []);

  const companyName =
    branding.company_name || "Shiv Shakti Tourism";

  const currentYear = new Date().getFullYear();

  const whatsappNumber = String(
    branding.whatsapp || ""
  ).replace(/\D/g, "");

  const whatsappLink = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        "Hello Shiv Shakti Tourism, I would like to enquire about a trip."
      )}`
    : "";

  return (
    <div className="public-site">

      <PublicNavbar />

      <main className="public-main">
        <Outlet />
      </main>

      <footer className="premium-footer">

        <div className="premium-footer-inner">

          <div className="premium-footer-main">

            <div className="premium-footer-brand">

              {branding.logo_url ? (
                <img
                  src={branding.logo_url}
                  alt={companyName}
                  className="premium-footer-logo"
                />
              ) : (
                <h2>{companyName}</h2>
              )}

              <p>
                Discover comfortable journeys, memorable
                destinations and dependable driver-operated
                travel experiences with Shiv Shakti Tourism.
              </p>

              <div className="premium-footer-socials">
                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="WhatsApp"
                  >
                    <MessageCircle size={18} />
                  </a>
                )}


              </div>

            </div>

            <div className="premium-footer-column">
              <h4>Explore</h4>

              <Link to="/">Home</Link>
              <Link to="/vehicles">Our Vehicles</Link>
              <Link to="/trips">Packages</Link>
              <Link to="/contact">Contact Us</Link>
            </div>

            <div className="premium-footer-column">
              <h4>Our Services</h4>

              <Link to="/vehicles">Vehicle Travel</Link>
              <Link to="/trips">Tour Packages</Link>
              <Link to="/contact">Custom Trips</Link>
              <Link to="/contact">Plan Your Journey</Link>
            </div>

            <div className="premium-footer-column premium-footer-contact">
              <h4>Get In Touch</h4>

              {branding.address && (
                <div className="premium-footer-contact-item">
                  <MapPin size={18} />
                  <span>{branding.address}</span>
                </div>
              )}

              {branding.phone && (
                <a
                  href={`tel:${branding.phone}`}
                  className="premium-footer-contact-item"
                >
                  <Phone size={18} />
                  <span>{branding.phone}</span>
                </a>
              )}

              {branding.email && (
                <a
                  href={`mailto:${branding.email}`}
                  className="premium-footer-contact-item"
                >
                  <Mail size={18} />
                  <span>{branding.email}</span>
                </a>
              )}

              <Link
                to="/contact"
                className="premium-footer-cta"
              >
                Plan Your Trip
                <ArrowUpRight size={17} />
              </Link>
            </div>

          </div>

          <div className="premium-footer-bottom">

            <p>
              © {currentYear} {companyName}. All rights reserved.
            </p>

            <p>
              Designed for journeys worth remembering.
            </p>

          </div>

        </div>

      </footer>

    </div>
  );
}


/*import { Outlet } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";

export default function PublicLayout() {
  return (
    <div className="public-site">
      <PublicNavbar />

      <main className="public-main">
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="public-footer-inner">
          <div>
            <h3>Shiv Shakti Tourism</h3>
            <p>
              Comfortable, driver-operated journeys.
              Travel with confidence.
            </p>
          </div>

          <p className="public-footer-copy">
            © {new Date().getFullYear()} Shiv Shakti Tourism.
            All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}*/
