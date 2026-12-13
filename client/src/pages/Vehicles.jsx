
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  CarFront,
  Edit,
  Star,
  Users,
  BriefcaseBusiness,
  X,
  RefreshCw,
  CheckCircle2,
  CalendarCheck,
} from "lucide-react";

import api from "../services/api";

const emptyForm = {
  name: "",
  category: "MPV",
  seats: 7,
  luggage_capacity: 3,
  description: "",
  image_url: "",
  is_featured: false,
};

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function fetchVehicles() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/vehicles");
      setVehicles(response.data.vehicles || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load vehicles."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVehicles();
  }, []);

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
    setShowForm(true);
  }

  function openEditForm(vehicle) {
    setEditingId(vehicle.id);

    setForm({
      name: vehicle.name || "",
      category: vehicle.category || "",
      seats: Number(vehicle.seats),
      luggage_capacity: Number(vehicle.luggage_capacity || 0),
      description: vehicle.description || "",
      image_url: vehicle.image_url || "",
      is_featured: Boolean(vehicle.is_featured),
      is_active: Boolean(vehicle.is_active),
    });

    setMessage("");
    setError("");
    setShowForm(true);
  }

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be less than 2 MB.");
      e.target.value = "";
      return;
    }

    const imageData = new FormData();
    imageData.append("image", file);

    setUploadingImage(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post(
        "/admin/vehicles/image",
        imageData
      );

      if (response.data.success) {
        updateField("image_url", response.data.image_url);
        setMessage("Vehicle image uploaded successfully.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to upload vehicle image."
      );
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      name: form.name.trim(),
      category: form.category || null,
      seats: Number(form.seats),
      luggage_capacity: Number(form.luggage_capacity),
      description: form.description || null,
      image_url: form.image_url.trim() || null,
      is_featured: form.is_featured,
    };

    try {
      if (editingId) {
        await api.put(`/admin/vehicles/${editingId}`, {
          ...payload,
          is_active: form.is_active,
        });

        setMessage("Vehicle updated successfully.");
      } else {
        await api.post("/admin/vehicles", payload);
        setMessage("Vehicle added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await fetchVehicles();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save vehicle."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(vehicle) {
    const payload = {
      name: vehicle.name,
      category: vehicle.category,
      seats: Number(vehicle.seats),
      luggage_capacity: Number(vehicle.luggage_capacity || 0),
      description: vehicle.description || null,
      image_url: vehicle.image_url || null,
      is_featured: Boolean(vehicle.is_featured),
      is_active: !vehicle.is_active,
    };

    setError("");
    setMessage("");

    try {
      await api.put(`/admin/vehicles/${vehicle.id}`, payload);

      setMessage(
        `${vehicle.name} ${
          payload.is_active ? "activated" : "deactivated"
        } successfully.`
      );

      await fetchVehicles();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update vehicle status."
      );
    }
  }

  const filteredVehicles = vehicles.filter((vehicle) =>
    vehicle.name.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = vehicles.filter(
    (vehicle) => vehicle.is_active
  ).length;

  const featuredCount = vehicles.filter(
    (vehicle) => vehicle.is_featured
  ).length;

  const availableCount = vehicles.filter(
    (vehicle) =>
      vehicle.is_active && vehicle.is_available !== false
  ).length;

  const assignedCount = vehicles.filter(
    (vehicle) => vehicle.is_available === false
  ).length;

  return (
    <div className="vehicles-page">

      <div className="page-heading vehicle-heading">
        <div>
          <span className="page-eyebrow">FLEET MANAGEMENT</span>
          <h1>Vehicles</h1>
          <p>Manage your driver-operated tourism vehicles.</p>
        </div>

        <button className="primary-button" onClick={openAddForm}>
          <Plus size={18} />
          Add Vehicle
        </button>
      </div>

      {message && (
        <div className="success-message">{message}</div>
      )}

      {error && (
        <div className="error-message">{error}</div>
      )}

      <div className="vehicle-stats">

        <div className="vehicle-stat">
          <CarFront size={23} />
          <div>
            <span>Total Vehicles</span>
            <strong>{vehicles.length}</strong>
          </div>
        </div>

        <div className="vehicle-stat">
          <RefreshCw size={23} />
          <div>
            <span>Active Vehicles</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="vehicle-stat">
          <CheckCircle2 size={23} />
          <div>
            <span>Available</span>
            <strong>{availableCount}</strong>
          </div>
        </div>

        <div className="vehicle-stat">
          <CalendarCheck size={23} />
          <div>
            <span>Currently Assigned</span>
            <strong>{assignedCount}</strong>
          </div>
        </div>

        <div className="vehicle-stat">
          <Star size={23} />
          <div>
            <span>Featured Vehicles</span>
            <strong>{featuredCount}</strong>
          </div>
        </div>

      </div>

      <div className="vehicle-toolbar">
        <div className="vehicle-search">
          <Search size={19} />
          <input
            placeholder="Search vehicles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          className="refresh-button"
          onClick={fetchVehicles}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="vehicle-empty">Loading vehicles...</div>
      ) : filteredVehicles.length === 0 ? (
        <div className="vehicle-empty">
          <CarFront size={40} />
          <h3>No vehicles found</h3>
          <p>Add your first vehicle to get started.</p>
        </div>
      ) : (
        <div className="vehicle-grid">

          {filteredVehicles.map((vehicle) => {
            const isAvailable = vehicle.is_available !== false;

            return (
              <div className="vehicle-card" key={vehicle.id}>

                <div className="vehicle-image">
                  {vehicle.image_url ? (
                    <img
                      src={vehicle.image_url}
                      alt={vehicle.name}
                    />
                  ) : (
                    <CarFront size={65} />
                  )}

                  {vehicle.is_featured && (
                    <span className="featured-label">
                      <Star size={13} fill="currentColor" />
                      Featured
                    </span>
                  )}

                  <span
                    className={`vehicle-status ${
                      vehicle.is_active
                        ? "active-status"
                        : "inactive-status"
                    }`}
                  >
                    {vehicle.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="vehicle-card-content">

                  <span className="vehicle-category">
                    {vehicle.category || "Vehicle"}
                  </span>

                  <h3>{vehicle.name}</h3>

                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 11px",
                      borderRadius: "20px",
                      marginTop: "8px",
                      marginBottom: "12px",
                      fontSize: "12px",
                      fontWeight: 700,
                      color: isAvailable ? "#167044" : "#a35a13",
                      background: isAvailable ? "#e7f6ed" : "#fff1df",
                    }}
                  >
                    {isAvailable ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <CalendarCheck size={14} />
                    )}

                    {isAvailable ? "Available" : "Assigned"}
                  </div>

                  {!isAvailable && vehicle.assigned_booking_code && (
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#a35a13",
                        marginBottom: "12px",
                        fontWeight: 600,
                      }}
                    >
                      Booking: {vehicle.assigned_booking_code}
                    </div>
                  )}

                  <div className="vehicle-details">
                    <span>
                      <Users size={16} />
                      {vehicle.seats} Seats
                    </span>

                    <span>
                      <BriefcaseBusiness size={16} />
                      {vehicle.luggage_capacity || 0} Bags
                    </span>
                  </div>

                  <p className="vehicle-description">
                    {vehicle.description || "No description added."}
                  </p>

                  <div className="vehicle-actions">

                    <button
                      className="edit-button"
                      onClick={() => openEditForm(vehicle)}
                    >
                      <Edit size={15} />
                      Edit
                    </button>

                    <button
                      className="status-button"
                      onClick={() => toggleStatus(vehicle)}
                    >
                      {vehicle.is_active ? "Deactivate" : "Activate"}
                    </button>

                  </div>

                </div>
              </div>
            );
          })}

        </div>
      )}

      {showForm && (
        <div className="vehicle-modal-overlay">

          <div className="vehicle-modal">

            <div className="modal-heading">
              <div>
                <h2>{editingId ? "Edit Vehicle" : "Add New Vehicle"}</h2>
                <p>Enter your vehicle information below.</p>
              </div>

              <button
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <label>Vehicle Name *</label>
              <input
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Maruti Suzuki Ertiga"
                minLength={2}
                maxLength={120}
                required
              />

              <div className="vehicle-form-row">

                <div>
                  <label>Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => updateField("category", e.target.value)}
                  >
                    <option value="MPV">MPV</option>
                    <option value="SUV">SUV</option>
                    <option value="Sedan">Sedan</option>
                    <option value="Hatchback">Hatchback</option>
                    <option value="Tempo Traveller">Tempo Traveller</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label>Passenger Seats *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={form.seats}
                    onChange={(e) => updateField("seats", e.target.value)}
                    required
                  />
                </div>

              </div>

              <label>Luggage Capacity (Bags)</label>
              <input
                type="number"
                min="0"
                value={form.luggage_capacity}
                onChange={(e) =>
                  updateField("luggage_capacity", e.target.value)
                }
              />

              <label>Vehicle Image</label>

              <div className="vehicle-upload-box">

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                />

                <p>Upload JPG, PNG or WEBP. Maximum size: 2 MB.</p>

                {uploadingImage && (
                  <p className="upload-status">
                    Uploading image to Cloudinary...
                  </p>
                )}

                {form.image_url && (
                  <div className="vehicle-upload-preview">
                    <img
                      src={form.image_url}
                      alt="Vehicle preview"
                    />

                    <button
                      type="button"
                      className="status-button"
                      onClick={() => updateField("image_url", "")}
                    >
                      Remove Image
                    </button>
                  </div>
                )}

              </div>

              <label>Description</label>
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) =>
                  updateField("description", e.target.value)
                }
                placeholder="Describe your vehicle..."
              />

              <label className="vehicle-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) =>
                    updateField("is_featured", e.target.checked)
                  }
                />
                Feature this vehicle on the website
              </label>

              {editingId && (
                <label className="vehicle-checkbox">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      updateField("is_active", e.target.checked)
                    }
                  />
                  Vehicle is active
                </label>
              )}

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving || uploadingImage}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Add Vehicle"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
