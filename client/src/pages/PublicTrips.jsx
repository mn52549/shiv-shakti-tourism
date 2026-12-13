
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import api from "../services/api";
import {
  getWhatsAppNumber,
  openWhatsApp,
} from "../utils/whatsapp";

function PublicTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");

  useEffect(() => {
    async function fetchTrips() {
      try {
        const response = await api.get("/public/trips");

        if (response.data.success) {
          setTrips(response.data.trips || []);
        } else {
          setError("Unable to load trips.");
        }
      } catch (err) {
        console.error("Public trips error:", err);
        setError("Unable to load trips. Please try again later.");
      } finally {
        setLoading(false);
      }
    }

    fetchTrips();

    getWhatsAppNumber().then(setWhatsappNumber);
  }, []);

  const handleWhatsAppEnquiry = (trip) => {
    const message =
      `Hello Shiv Shakti Tourism!\n\n` +
      `I am interested in booking the following trip:\n\n` +
      `Trip: ${trip.name}\n` +
      `Starting Location: ${trip.starting_location || "To be confirmed"}\n` +
      `Destination: ${trip.destination || "To be confirmed"}\n` +
      `Duration: ${trip.duration || "On request"}\n` +
      `Starting Price: ${
        trip.base_price != null
          ? `₹${Number(trip.base_price).toLocaleString("en-IN")}`
          : "Price on request"
      }\n\n` +
      `Please share availability and complete pricing details.\n\n` +
      `Thank you.`;

    openWhatsApp(whatsappNumber, message);
  };

  return (
    <main className="public-trips-page">
      <section className="public-trips-section">
        <div className="public-trips-heading">
          <span className="public-eyebrow">SHIV SHAKTI TOURISM</span>
          <h1>Explore Our Trips</h1>
          <p>
            Discover destinations and plan your next journey with us.
          </p>
        </div>

        {loading && (
          <p className="public-trip-message">Loading trips...</p>
        )}

        {error && (
          <p className="public-trip-message">{error}</p>
        )}

        {!loading && !error && trips.length === 0 && (
          <p className="public-trip-message">
            No trips are currently available.
          </p>
        )}

        {!loading && !error && trips.length > 0 && (
          <div className="public-trips-grid">
            {trips.map((trip) => (
              <article className="public-trip-card" key={trip.id}>
                <span className="public-trip-tag">
                  AVAILABLE JOURNEY
                </span>

                <h2>{trip.name}</h2>

                <div className="public-trip-route">
                  <div>
                    <span>STARTING FROM</span>
                    <strong>
                      {trip.starting_location || "To be confirmed"}
                    </strong>
                  </div>

                  <div className="public-trip-route-line"></div>

                  <div>
                    <span>DESTINATION</span>
                    <strong>
                      {trip.destination || "To be confirmed"}
                    </strong>
                  </div>
                </div>

                <div className="public-trip-duration">
                  Duration: {trip.duration || "On request"}
                </div>

                <p className="public-trip-description">
                  {trip.description || "Contact us for trip details."}
                </p>

                <div className="public-trip-card-bottom">
                  <div className="public-trip-price">
                    <span>Starting price</span>
                    <strong>
                      {trip.base_price != null
                        ? `₹${Number(trip.base_price).toLocaleString("en-IN")}`
                        : "Price on request"}
                    </strong>
                  </div>

                  <Link to="/contact" className="public-trip-enquire">
                    Enquire Now →
                  </Link>
                </div>

                <button
                  type="button"
                  className="trip-whatsapp-button"
                  onClick={() => handleWhatsAppEnquiry(trip)}
                >
                  <MessageCircle size={18} />
                  Enquire on WhatsApp
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default PublicTrips;
