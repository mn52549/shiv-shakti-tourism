
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BriefcaseBusiness,
  ArrowUpRight,
  CarFront,
  RefreshCw,
  MessageCircle,
} from "lucide-react";
import api from "../services/api";
import {
  getWhatsAppNumber,
  openWhatsApp,
} from "../utils/whatsapp";

export default function PublicVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");

  useEffect(() => {
    async function fetchVehicles() {
      try {
        const response = await api.get("/public/vehicles");

        if (response.data.success) {
          setVehicles(response.data.vehicles || []);
        } else {
          setError("Unable to load vehicles.");
        }
      } catch (err) {
        console.error("Public vehicles error:", err);
        setError("Unable to load vehicles. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    async function loadWhatsApp() {
      const number = await getWhatsAppNumber();
      setWhatsappNumber(number);
    }

    fetchVehicles();
    loadWhatsApp();
  }, []);

  const handleWhatsAppEnquiry = (vehicle) => {
    const message =
      `Hello Shiv Shakti Tourism!\n\n` +
      `I am interested in booking your vehicle.\n\n` +
      `Vehicle: ${vehicle.name}\n` +
      `Category: ${vehicle.category || "Passenger Vehicle"}\n` +
      `Seats: ${vehicle.seats || "Not specified"}\n\n` +
      `Please share availability and pricing details.\n\n` +
      `Thank you.`;

    openWhatsApp(whatsappNumber, message);
  };

  return (
    <div className="vehicles-page">
      <section className="vehicles-hero">
        <div className="vehicles-container">
          <span className="public-eyebrow">
            SHIV SHAKTI TOURISM
          </span>

          <h1>
            Travel comfortably.
            <br />
            <span>Arrive confidently.</span>
          </h1>

          <p>
            Explore our passenger vehicles for comfortable,
            driver-operated journeys and memorable trips.
          </p>
        </div>
      </section>

      <section className="vehicles-section">
        <div className="vehicles-container">
          <div className="vehicles-section-heading">
            <div>
              <span className="public-eyebrow">OUR FLEET</span>
              <h2>Choose your vehicle</h2>
              <p>
                Find the right vehicle for your next journey.
              </p>
            </div>

            <span className="vehicles-count">
              {vehicles.length}{" "}
              {vehicles.length === 1 ? "Vehicle" : "Vehicles"}
            </span>
          </div>

          {loading && (
            <div className="vehicles-message">
              <RefreshCw className="loading-icon" size={25} />
              <p>Loading our vehicles...</p>
            </div>
          )}

          {!loading && error && (
            <div className="vehicles-message">
              <p>{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="vehicles-retry"
              >
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && vehicles.length === 0 && (
            <div className="vehicles-message">
              <CarFront size={38} />
              <h3>No vehicles available right now</h3>
              <p>Please contact us for travel arrangements.</p>
            </div>
          )}

          {!loading && !error && vehicles.length > 0 && (
            <div className="vehicles-grid">
              {vehicles.map((vehicle) => (
                <article
                  className="public-vehicle-card"
                  key={vehicle.id}
                >
                  <div className="public-vehicle-image">
                    {vehicle.image_url ? (
                      <img
                        src={vehicle.image_url}
                        alt={vehicle.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="vehicle-image-placeholder">
                        <CarFront size={65} strokeWidth={1.2} />
                        <span>Vehicle image coming soon</span>
                      </div>
                    )}

                    {vehicle.is_featured && (
                      <span className="vehicle-featured-badge">
                        Featured
                      </span>
                    )}
                  </div>

                  <div className="public-vehicle-content">
                    <div className="public-vehicle-title">
                      <div>
                        <span className="vehicle-category">
                          {vehicle.category || "Passenger Vehicle"}
                        </span>

                        <h3>{vehicle.name}</h3>
                      </div>
                    </div>

                    <p className="public-vehicle-description">
                      {vehicle.description ||
                        "Contact us to learn more about this vehicle."}
                    </p>

                    <div className="public-vehicle-specs">
                      <div>
                        <Users size={19} />
                        <span>{vehicle.seats} Seats</span>
                      </div>

                      <div>
                        <BriefcaseBusiness size={19} />
                        <span>
                          {vehicle.luggage_capacity} Luggage
                        </span>
                      </div>
                    </div>

                    <div className="vehicle-action-buttons">
                      <Link
                        to="/contact"
                        className="vehicle-enquiry-button"
                      >
                        Enquire Now
                        <ArrowUpRight size={18} />
                      </Link>

                      <button
                        type="button"
                        className="vehicle-whatsapp-button"
                        onClick={() => handleWhatsAppEnquiry(vehicle)}
                      >
                        <MessageCircle size={18} />
                        WhatsApp
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="vehicles-bottom-cta">
        <div className="vehicles-container">
          <h2>Need help choosing a vehicle?</h2>
          <p>
            Tell us about your journey. We'll help you plan
            the right travel arrangement.
          </p>
          <Link to="/contact" className="vehicles-cta-button">
            Contact Us
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}
