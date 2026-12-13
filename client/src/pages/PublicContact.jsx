
import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import api from "../services/api";
import {
  getWhatsAppNumber,
  openWhatsApp,
} from "../utils/whatsapp";

function PublicContact() {
  const [trips, setTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [whatsappNumber, setWhatsappNumber] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    trip_type: "package",
    trip_id: "",
    pickup_location: "",
    destination: "",
    travel_date: "",
    return_date: "",
    passengers: "1",
    customer_note: "",
  });

  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    async function fetchTrips() {
      try {
        const response = await api.get("/public/trips");

        if (response.data.success) {
          setTrips(response.data.trips || []);
        }
      } catch (err) {
        setError("Unable to load available trips.");
      } finally {
        setLoadingTrips(false);
      }
    }

    fetchTrips();
    getWhatsAppNumber().then(setWhatsappNumber);
  }, []);

  function updateField(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function calculateTripDays() {
    if (!form.travel_date || !form.return_date) {
      return null;
    }

    const start = new Date(`${form.travel_date}T00:00:00`);
    const end = new Date(`${form.return_date}T00:00:00`);

    const difference = Math.round(
      (end - start) / (1000 * 60 * 60 * 24)
    );

    return difference + 1;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess(null);

    if (form.trip_type === "package" && !form.trip_id) {
      setError("Please select a trip.");
      return;
    }

    if (form.trip_type === "custom") {
      if (
        !form.pickup_location.trim() ||
        !form.destination.trim() ||
        !form.travel_date ||
        !form.return_date
      ) {
        setError(
          "Please enter pickup, destination, start date and return date."
        );
        return;
      }

      if (form.return_date < form.travel_date) {
        setError(
          "Return date cannot be before the travel start date."
        );
        return;
      }

      if (calculateTripDays() > 365) {
        setError("Trip duration cannot exceed 365 days.");
        return;
      }
    }

    if (
      !form.full_name.trim() ||
      !form.phone.trim() ||
      !form.travel_date ||
      !form.passengers
    ) {
      setError("Please fill all required fields.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        ...form,
        passengers: Number(form.passengers),
        trip_id:
          form.trip_type === "package"
            ? Number(form.trip_id)
            : null,
        trip_days:
          form.trip_type === "custom"
            ? calculateTripDays()
            : null,
        return_date:
          form.trip_type === "custom"
            ? form.return_date
            : null,
      };

      const response = await api.post(
        "/public/enquiries",
        payload
      );

      if (response.data.success) {
        setSuccess(response.data.booking);

        setForm({
          full_name: "",
          phone: "",
          email: "",
          trip_type: "package",
          trip_id: "",
          pickup_location: "",
          destination: "",
          travel_date: "",
          return_date: "",
          passengers: "1",
          customer_note: "",
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit your enquiry. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleWhatsAppContact() {
    const selectedTrip = trips.find(
      (trip) => String(trip.id) === form.trip_id
    );

    const tripDays = calculateTripDays();

    const message =
      `Hello Shiv Shakti Tourism!\n\n` +
      `I would like to enquire about a journey.\n\n` +
      `Name: ${form.full_name || "Not provided"}\n` +
      `Phone: ${form.phone || "Not provided"}\n` +
      `Email: ${form.email || "Not provided"}\n` +
      `Trip Type: ${
        form.trip_type === "custom"
          ? "Customize My Trip"
          : "Existing Trip"
      }\n` +
      `Trip: ${
        form.trip_type === "custom"
          ? "Custom Journey"
          : selectedTrip?.name || "Not selected"
      }\n` +
      `Pickup: ${
        form.trip_type === "custom"
          ? form.pickup_location || "Not provided"
          : selectedTrip?.starting_location || "Not provided"
      }\n` +
      `Drop: ${
        form.trip_type === "custom"
          ? form.destination || "Not provided"
          : selectedTrip?.destination || "Not provided"
      }\n` +
      `Start Date: ${form.travel_date || "Not decided"}\n` +
      `Return Date: ${
        form.return_date || "Not decided"
      }\n` +
      `Trip Duration: ${
        form.trip_type === "custom"
          ? tripDays
            ? `${tripDays} Days`
            : "Not calculated"
          : selectedTrip?.duration || "Not specified"
      }\n` +
      `Passengers: ${form.passengers}\n` +
      `Additional Requirements: ${form.customer_note || "None"}\n\n` +
      `Please share availability and pricing details.\n\n` +
      `Thank you.`;

    openWhatsApp(whatsappNumber, message);
  }

  return (
    <main className="public-contact-page">
      <section className="public-contact-container">

        <div className="public-contact-heading">
          <span className="public-eyebrow">
            SHIV SHAKTI TOURISM
          </span>

          <h1>Plan Your Journey</h1>

          <p>
            Share your travel requirements and our team will contact you
            regarding your journey.
          </p>
        </div>

        {success && (
          <div className="enquiry-success">
            <h2>Enquiry Submitted Successfully!</h2>
            <p>Your enquiry has been received.</p>
            <strong>
              Booking Reference: {success.booking_code}
            </strong>
            <p>Status: Pending confirmation</p>
          </div>
        )}

        {error && (
          <div className="enquiry-error">
            {error}
          </div>
        )}

        <form
          className="public-contact-form"
          onSubmit={handleSubmit}
        >
          <h2>Travel Enquiry Form</h2>

          <div className="contact-form-grid">

            <div className="contact-form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={updateField}
                placeholder="Enter your full name"
                maxLength={100}
                required
              />
            </div>

            <div className="contact-form-group">
              <label>Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={updateField}
                placeholder="Enter your phone number"
                maxLength={20}
                required
              />
            </div>

            <div className="contact-form-group">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={updateField}
                placeholder="Enter your email (optional)"
                maxLength={150}
              />
            </div>

            <div className="contact-form-group">
              <label>Select Trip Type *</label>
              <select
                name="trip_type"
                value={form.trip_type}
                onChange={(e) => {
                  setForm((previous) => ({
                    ...previous,
                    trip_type: e.target.value,
                    trip_id: "",
                    pickup_location: "",
                    destination: "",
                    travel_date: "",
                    return_date: "",
                  }));
                }}
                required
              >
                <option value="package">
                  Choose an Existing Trip
                </option>

                <option value="custom">
                  Customize My Trip
                </option>
              </select>
            </div>

            {form.trip_type === "package" ? (
              <div className="contact-form-group">
                <label>Select Available Trip *</label>

                <select
                  name="trip_id"
                  value={form.trip_id}
                  onChange={updateField}
                  required
                  disabled={loadingTrips || trips.length === 0}
                >
                  <option value="">
                    {loadingTrips
                      ? "Loading trips..."
                      : "Choose a trip"}
                  </option>

                  {trips.map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {trip.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div className="contact-form-group">
                  <label>Pickup Location *</label>

                  <input
                    type="text"
                    name="pickup_location"
                    value={form.pickup_location}
                    onChange={updateField}
                    placeholder="Enter pickup location"
                    maxLength={200}
                    required
                  />
                </div>

                <div className="contact-form-group">
                  <label>Drop Location *</label>

                  <input
                    type="text"
                    name="destination"
                    value={form.destination}
                    onChange={updateField}
                    placeholder="Enter drop location"
                    maxLength={200}
                    required
                  />
                </div>
              </>
            )}

            <div className="contact-form-group">
              <label>Start Date *</label>

              <input
                type="date"
                name="travel_date"
                value={form.travel_date}
                onChange={updateField}
                min={today}
                required
              />
            </div>

            {form.trip_type === "custom" && (
              <>
                <div className="contact-form-group">
                  <label>Return Date *</label>

                  <input
                    type="date"
                    name="return_date"
                    value={form.return_date}
                    onChange={updateField}
                    min={form.travel_date || today}
                    required
                  />
                </div>

                {form.travel_date && form.return_date && (
                  <div className="contact-form-group">
                    <label>Trip Duration</label>

                    <input
                      type="text"
                      value={
                        form.return_date >= form.travel_date
                          ? `${calculateTripDays()} Days`
                          : "Invalid date range"
                      }
                      readOnly
                    />
                  </div>
                )}
              </>
            )}

            <div className="contact-form-group">
              <label>Number of Passengers *</label>

              <input
                type="number"
                name="passengers"
                value={form.passengers}
                onChange={updateField}
                min="1"
                max="50"
                required
              />
            </div>

            <div className="contact-form-group full-width">
              <label>Additional Requirements</label>

              <textarea
                name="customer_note"
                value={form.customer_note}
                onChange={updateField}
                placeholder="Tell us about your travel requirements..."
                rows="4"
                maxLength={1000}
              />
            </div>

          </div>

          <button
            type="submit"
            className="public-contact-submit"
            disabled={
              submitting ||
              loadingTrips ||
              (form.trip_type === "package" && trips.length === 0)
            }
          >
            {submitting ? "Submitting..." : "Submit Enquiry"}
          </button>

          <div className="contact-whatsapp-divider">
            <span>OR CONTACT US DIRECTLY</span>
          </div>

          <button
            type="button"
            className="contact-whatsapp-button"
            onClick={handleWhatsAppContact}
          >
            <MessageCircle size={19} />
            Continue on WhatsApp
          </button>
        </form>

      </section>
    </main>
  );
}

export default PublicContact;
