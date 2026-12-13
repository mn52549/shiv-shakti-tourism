
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  MapPin,
  Clock,
  IndianRupee,
  X,
  Route,
  CalendarDays,
  CheckCircle2,
  EyeOff,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  starting_location: "",
  destination: "",
  duration: "",
  base_price: "",
  is_active: true,
};

function makeSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "") {
    return "Price on request";
  }

  return `₹${Number(value).toLocaleString("en-IN")}`;
}

export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function fetchTrips() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/trips");
      const result = response.data;
      setTrips(Array.isArray(result) ? result : result.trips || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load trips.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTrips();
  }, []);

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(trip) {
    setEditingId(trip.id);
    setForm({
      name: trip.name || "",
      slug: trip.slug || "",
      description: trip.description || "",
      starting_location: trip.starting_location || "",
      destination: trip.destination || "",
      duration: trip.duration || "",
      base_price: trip.base_price ?? "",
      is_active: trip.is_active !== false,
    });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleNameChange(value) {
    setForm((current) => ({
      ...current,
      name: value,
      ...(editingId ? {} : { slug: makeSlug(value) }),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim() || null,
      starting_location: form.starting_location.trim(),
      destination: form.destination.trim(),
      duration: form.duration.trim() || null,
      base_price: form.base_price === "" ? null : Number(form.base_price),
      ...(editingId ? { is_active: form.is_active } : {}),
    };

    if (
      !payload.name ||
      !payload.slug ||
      !payload.starting_location ||
      !payload.destination
    ) {
      setError(
        "Please fill in the trip name, slug, starting location and destination."
      );
      return;
    }

    if (
      payload.base_price !== null &&
      (!Number.isFinite(payload.base_price) || payload.base_price <= 0)
    ) {
      setError("Base price must be greater than zero, or left blank.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await api.put(`/admin/trips/${editingId}`, payload);
        setMessage("Trip updated successfully.");
      } else {
        await api.post("/admin/trips", payload);
        setMessage("Trip added successfully.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await fetchTrips();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save trip.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(trip) {
    setError("");
    setMessage("");

    const newStatus = trip.is_active !== true;

    const payload = {
      name: trip.name,
      slug: trip.slug,
      description: trip.description || null,
      starting_location: trip.starting_location,
      destination: trip.destination,
      duration: trip.duration || null,
      base_price:
        trip.base_price === null || trip.base_price === undefined
          ? null
          : Number(trip.base_price),
      is_active: newStatus,
    };

    try {
      const response = await api.put(`/admin/trips/${trip.id}`, payload);

      if (response.data.success === false) {
        throw new Error(response.data.message || "Status update failed.");
      }

      setMessage(
        `Trip ${newStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchTrips();
    } catch (err) {
      console.error("Trip status update error:", err.response?.data || err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update trip status."
      );
    }
  }

  const filteredTrips = trips.filter((trip) =>
    [
      trip.name,
      trip.starting_location,
      trip.destination,
      trip.slug,
    ].some((value) =>
      (value || "").toLowerCase().includes(search.toLowerCase().trim())
    )
  );

  const activeTrips = trips.filter((trip) => trip.is_active === true).length;
  const inactiveTrips = trips.length - activeTrips;
  const pricedTrips = trips.filter(
    (trip) => trip.base_price !== null && trip.base_price !== undefined
  );
  const lowestPrice =
    pricedTrips.length > 0
      ? Math.min(...pricedTrips.map((trip) => Number(trip.base_price)))
      : null;

  return (
    <div className="page-container trips-page">
      <div className="trips-heading">
        <div>
          <div className="trips-eyebrow">
            <Route size={15} />
            TOUR OPERATIONS
          </div>
          <h1>Trip Management</h1>
          <p>Build, organize and manage your travel experiences.</p>
        </div>

        <button className="trips-add-button" onClick={openAddForm}>
          <Plus size={19} />
          Create New Trip
        </button>
      </div>

      {error && !showForm && (
        <div className="trips-alert trips-alert-error">{error}</div>
      )}

      {message && !showForm && (
        <div className="trips-alert trips-alert-success">{message}</div>
      )}

      <div className="trips-stats-grid">
        <div className="trips-stat-card">
          <div className="trips-stat-icon trips-stat-icon-dark">
            <Route size={21} />
          </div>
          <div>
            <span>Total Trips</span>
            <strong>{trips.length}</strong>
            <small>All created trips</small>
          </div>
        </div>

        <div className="trips-stat-card">
          <div className="trips-stat-icon trips-stat-icon-green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Active Trips</span>
            <strong>{activeTrips}</strong>
            <small>Available on website</small>
          </div>
        </div>

        <div className="trips-stat-card">
          <div className="trips-stat-icon trips-stat-icon-muted">
            <EyeOff size={21} />
          </div>
          <div>
            <span>Inactive Trips</span>
            <strong>{inactiveTrips}</strong>
            <small>Currently hidden</small>
          </div>
        </div>

        <div className="trips-stat-card">
          <div className="trips-stat-icon trips-stat-icon-gold">
            <IndianRupee size={21} />
          </div>
          <div>
            <span>Starting Price</span>
            <strong className="trips-price-stat">
              {lowestPrice !== null
                ? `₹${lowestPrice.toLocaleString("en-IN")}`
                : "—"}
            </strong>
            <small>Lowest listed trip price</small>
          </div>
        </div>
      </div>

      <div className="trips-list-panel">
        <div className="trips-list-header">
          <div>
            <h2>Your Trips</h2>
            <p>Manage routes, pricing and trip availability.</p>
          </div>

          <button
            type="button"
            className="trips-refresh-button"
            onClick={fetchTrips}
            disabled={loading}
            title="Refresh trips"
          >
            <RefreshCw size={16} className={loading ? "trips-spinning" : ""} />
            Refresh
          </button>
        </div>

        <div className="trips-toolbar">
          <div className="trips-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trip name, route or slug..."
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <span className="trips-result-count">
            Showing <strong>{filteredTrips.length}</strong> of{" "}
            <strong>{trips.length}</strong> trips
          </span>
        </div>

        {loading ? (
          <div className="trips-empty-state">
            <RefreshCw size={25} className="trips-spinning" />
            <strong>Loading trips</strong>
            <span>Please wait while your trips are fetched.</span>
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="trips-empty-state">
            <div className="trips-empty-icon">
              <Route size={27} />
            </div>
            <strong>
              {search ? "No matching trips found" : "No trips created yet"}
            </strong>
            <span>
              {search
                ? "Try another search term."
                : "Create your first trip to start managing your travel packages."}
            </span>
            {!search && (
              <button className="trips-add-button" onClick={openAddForm}>
                <Plus size={17} />
                Create First Trip
              </button>
            )}
          </div>
        ) : (
          <div className="trips-cards-grid">
            {filteredTrips.map((trip) => (
              <article className="trips-admin-card" key={trip.id}>
                <div className="trips-card-topline">
                  <span
                    className={`trips-status ${
                      trip.is_active ? "is-active" : "is-inactive"
                    }`}
                  >
                    <span />
                    {trip.is_active ? "Active" : "Inactive"}
                  </span>

                  <button
                    type="button"
                    className="trips-edit-button"
                    onClick={() => openEditForm(trip)}
                    title="Edit trip"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>
                </div>

                <div className="trips-card-title">
                  <h3>{trip.name}</h3>
                  <span>/{trip.slug}</span>
                </div>

                <div className="trips-route-box">
                  <div className="trips-route-point">
                    <span className="trips-route-dot start-dot" />
                    <div>
                      <small>STARTING FROM</small>
                      <strong>{trip.starting_location}</strong>
                    </div>
                  </div>

                  <div className="trips-route-connector" />

                  <div className="trips-route-point">
                    <span className="trips-route-dot end-dot" />
                    <div>
                      <small>DESTINATION</small>
                      <strong>{trip.destination}</strong>
                    </div>
                  </div>
                </div>

                {trip.description ? (
                  <p className="trips-card-description">
                    {trip.description}
                  </p>
                ) : (
                  <p className="trips-card-description trips-no-description">
                    No trip description added.
                  </p>
                )}

                <div className="trips-card-meta">
                  <div>
                    <Clock size={16} />
                    <span>{trip.duration || "Duration not set"}</span>
                  </div>
                  <div className="trips-card-price">
                    <IndianRupee size={16} />
                    <strong>
                      {trip.base_price != null
                        ? Number(trip.base_price).toLocaleString("en-IN")
                        : "On request"}
                    </strong>
                  </div>
                </div>

                <div className="trips-card-footer">
                  <span>
                    <CalendarDays size={14} />
                    Trip #{trip.id}
                  </span>

                  <button
                    type="button"
                    className={`trips-toggle-button ${
                      trip.is_active ? "deactivate" : "activate"
                    }`}
                    onClick={() => toggleStatus(trip)}
                  >
                    {trip.is_active ? "Deactivate" : "Activate"}
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div
          className="trips-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <div
            className="trips-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="trip-modal-title"
          >
            <div className="trips-modal-header">
              <div>
                <span className="trips-modal-eyebrow">
                  TRIP CONFIGURATION
                </span>
                <h2 id="trip-modal-title">
                  {editingId ? "Edit Trip Details" : "Create New Trip"}
                </h2>
                <p>
                  {editingId
                    ? "Update the route, pricing and details of this trip."
                    : "Add a new travel experience to your trip collection."}
                </p>
              </div>

              <button
                type="button"
                className="trips-modal-close"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div className="trips-alert trips-alert-error">{error}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="trips-form-section">
                <div className="trips-form-section-heading">
                  <span>01</span>
                  <div>
                    <h3>Basic Information</h3>
                    <p>Give your trip a clear name and web address.</p>
                  </div>
                </div>

                <div className="trips-form-grid">
                  <label className="trips-form-field trips-full-width">
                    <span>Trip Name <b>*</b></span>
                    <input
                      value={form.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Surat to Dwarka Tour"
                      required
                    />
                  </label>

                  <label className="trips-form-field trips-full-width">
                    <span>URL Slug <b>*</b></span>
                    <input
                      value={form.slug}
                      onChange={(e) =>
                        updateField("slug", makeSlug(e.target.value))
                      }
                      placeholder="surat-to-dwarka-tour"
                      required
                    />
                    <small>
                      Used in the trip URL. Lowercase letters, numbers and
                      hyphens only.
                    </small>
                  </label>

                  <label className="trips-form-field">
                    <span>Starting Location <b>*</b></span>
                    <input
                      value={form.starting_location}
                      onChange={(e) =>
                        updateField("starting_location", e.target.value)
                      }
                      placeholder="e.g. Surat"
                      required
                    />
                  </label>

                  <label className="trips-form-field">
                    <span>Destination <b>*</b></span>
                    <input
                      value={form.destination}
                      onChange={(e) =>
                        updateField("destination", e.target.value)
                      }
                      placeholder="e.g. Dwarka"
                      required
                    />
                  </label>
                </div>
              </div>

              <div className="trips-form-section">
                <div className="trips-form-section-heading">
                  <span>02</span>
                  <div>
                    <h3>Trip Details & Pricing</h3>
                    <p>Set the estimated duration and starting price.</p>
                  </div>
                </div>

                <div className="trips-form-grid">
                  <label className="trips-form-field">
                    <span>Trip Duration</span>
                    <div className="trips-input-with-icon">
                      <Clock size={17} />
                      <input
                        value={form.duration}
                        onChange={(e) =>
                          updateField("duration", e.target.value)
                        }
                        placeholder="e.g. 3 Days / 2 Nights"
                      />
                    </div>
                  </label>

                  <label className="trips-form-field">
                    <span>Base Price (₹)</span>
                    <div className="trips-input-with-icon">
                      <IndianRupee size={17} />
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={form.base_price}
                        onChange={(e) =>
                          updateField("base_price", e.target.value)
                        }
                        placeholder="e.g. 15000"
                      />
                    </div>
                    <small>Leave blank if the price is decided on request.</small>
                  </label>

                  <label className="trips-form-field trips-full-width">
                    <span>Trip Description</span>
                    <textarea
                      rows="4"
                      value={form.description}
                      onChange={(e) =>
                        updateField("description", e.target.value)
                      }
                      placeholder="Describe the journey, route highlights and important trip information..."
                    />
                  </label>
                </div>
              </div>

              {editingId && (
                <div className="trips-active-setting">
                  <div>
                    <strong>Trip visibility</strong>
                    <span>
                      {form.is_active
                        ? "This trip is visible on the public website."
                        : "This trip is hidden from the public website."}
                    </span>
                  </div>
                  <label className="trips-switch">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        updateField("is_active", e.target.checked)
                      }
                    />
                    <span />
                  </label>
                </div>
              )}

              <div className="trips-modal-actions">
                <button
                  type="button"
                  className="trips-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="trips-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Create Trip"}
                  {!saving && <ArrowUpRight size={17} />}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
