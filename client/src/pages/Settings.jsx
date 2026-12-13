
import { useEffect, useState } from "react";
import api from "../services/api";

const initialSettings = {
  company_name: "",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  website_url: "",
  description: "",
  page_title: "",
  meta_description: "",
};

export default function Settings() {
  const [settings, setSettings] = useState(initialSettings);
  const [logoFile, setLogoFile] = useState(null);
const [logoPreview, setLogoPreview] = useState("");
const [logoUploading, setLogoUploading] = useState(false);
const [logoMessage, setLogoMessage] = useState("");
const [logoError, setLogoError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/settings");

      if (response.data.success) {
        setSettings({
          ...initialSettings,
          ...response.data.settings,
        });
      }
    } catch (err) {
      console.error("Settings fetch:", err);
      setError(
        err.response?.data?.message || "Unable to load settings."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setSettings((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
    setError("");
  };




const handleLogoChange = (e) => {
  const file = e.target.files?.[0];

  setLogoMessage("");
  setLogoError("");

  if (!file) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    setLogoError("Only JPG, PNG and WEBP images are allowed.");
    e.target.value = "";
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    setLogoError("Logo image must be smaller than 2 MB.");
    e.target.value = "";
    return;
  }

  setLogoFile(file);
  setLogoPreview(URL.createObjectURL(file));
};

const handleLogoUpload = async () => {
  if (!logoFile) {
    setLogoError("Please select a logo first.");
    return;
  }

  try {
    setLogoUploading(true);
    setLogoError("");
    setLogoMessage("");

    const formData = new FormData();
    formData.append("logo", logoFile);

    const response = await api.post(
      "/admin/settings/logo",
      formData
    );

    if (response.data.success) {
      const uploadedUrl = response.data.logo_url;

      setSettings((previous) => ({
        ...previous,
        logo_url: uploadedUrl,
      }));

      setLogoPreview(uploadedUrl);
      setLogoFile(null);
      setLogoMessage("Company logo uploaded successfully.");
    }
  } catch (err) {
    console.error("Logo upload:", err);
    setLogoError(
      err.response?.data?.message || "Unable to upload logo."
    );
  } finally {
    setLogoUploading(false);
  }
};



  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await api.put("/admin/settings", settings);

      if (response.data.success) {
        setSettings({
          ...initialSettings,
          ...response.data.settings,
        });


        setLogoPreview(response.data.settings.logo_url || "");

        setMessage("Website settings saved successfully.");
      }
    } catch (err) {
      console.error("Settings save:", err);
      setError(
        err.response?.data?.message || "Unable to save settings."
      );
    } finally {
      setSaving(false);
    }
  };



  if (loading) {
    return (
      <div className="page-container">
        <p>Loading website settings...</p>
      </div>
    );
  }

  return (
    <div className="page-container settings-page">
      <div className="page-header">
        <div>
          <h1>Website Settings</h1>
          <p>Manage your Shiv Shakti Tourism website information.</p>
        </div>

        <button
          type="button"
          className="primary-btn"
          onClick={fetchSettings}
        >
          Refresh
        </button>
      </div>

      {message && (
        <div className="settings-alert success">
          {message}
        </div>
      )}

      {error && (
        <div className="settings-alert error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>


<div className="settings-card">
  <div className="settings-card-header">
    <div>
      <h2>Company Logo</h2>
      <p>Upload your official Shiv Shakti Tourism logo.</p>
    </div>
    <span>00</span>
  </div>

  <div className="logo-upload-section">
    <div className="logo-preview">
      {logoPreview ? (
        <img src={logoPreview} alt="Company logo preview" />
      ) : (
        <div className="logo-placeholder">No Logo</div>
      )}
    </div>

    <div className="logo-upload-controls">
      <label htmlFor="company-logo">Select Logo Image</label>

      <input
        id="company-logo"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleLogoChange}
      />

      <small>JPG, PNG or WEBP. Maximum size: 2 MB.</small>

      <button
        type="button"
        className="primary-btn"
        onClick={handleLogoUpload}
        disabled={!logoFile || logoUploading}
      >
        {logoUploading ? "Uploading..." : "Upload Logo"}
      </button>

      {logoMessage && (
        <p className="settings-alert success">{logoMessage}</p>
      )}

      {logoError && (
        <p className="settings-alert error">{logoError}</p>
      )}
    </div>
  </div>
</div>


        <div className="settings-card">
          <div className="settings-card-header">
            <div>
              <h2>Business Profile</h2>
              <p>Basic information about your tourism business.</p>
            </div>
            <span>01</span>
          </div>

          <div className="settings-grid">
            <div className="settings-field full-width">
              <label>Company Name *</label>
              <input
                name="company_name"
                value={settings.company_name}
                onChange={handleChange}
                required
                maxLength={150}
                placeholder="Shiv Shakti Tourism"
              />
            </div>

            <div className="settings-field">
              <label>Phone Number</label>
              <input
                name="phone"
                value={settings.phone}
                onChange={handleChange}
                maxLength={30}
                placeholder="Enter phone number"
              />
            </div>

            <div className="settings-field">
              <label>WhatsApp Number</label>
              <input
                name="whatsapp"
                value={settings.whatsapp}
                onChange={handleChange}
                maxLength={30}
                placeholder="Enter WhatsApp number"
              />
            </div>

            <div className="settings-field full-width">
              <label>Business Email</label>
              <input
                type="email"
                name="email"
                value={settings.email}
                onChange={handleChange}
                maxLength={150}
                placeholder="Enter business email"
              />
            </div>

            <div className="settings-field full-width">
              <label>Business Address</label>
              <textarea
                name="address"
                value={settings.address}
                onChange={handleChange}
                maxLength={500}
                rows={3}
                placeholder="Enter complete business address"
              />
            </div>

            <div className="settings-field full-width">
              <label>Business Description</label>
              <textarea
                name="description"
                value={settings.description}
                onChange={handleChange}
                maxLength={2000}
                rows={4}
                placeholder="Describe your tourism services..."
              />
            </div>
          </div>
        </div>

        <div className="settings-card">
          <div className="settings-card-header">
            <div>
              <h2>Website Information</h2>
              <p>Manage your website's basic SEO information.</p>
            </div>
            <span>02</span>
          </div>

          <div className="settings-grid">
            <div className="settings-field full-width">
              <label>Website URL</label>
              <input
                type="url"
                name="website_url"
                value={settings.website_url}
                onChange={handleChange}
                maxLength={250}
                placeholder="https://example.com"
              />
            </div>

            <div className="settings-field full-width">
              <label>Website Page Title</label>
              <input
                name="page_title"
                value={settings.page_title}
                onChange={handleChange}
                maxLength={150}
                placeholder="Shiv Shakti Tourism"
              />
            </div>

            <div className="settings-field full-width">
              <label>Meta Description</label>
              <textarea
                name="meta_description"
                value={settings.meta_description}
                onChange={handleChange}
                maxLength={300}
                rows={3}
                placeholder="Write a short description for search engines..."
              />
              <small>
                {settings.meta_description.length}/300 characters
              </small>
            </div>
          </div>
        </div>

        <div className="settings-save-bar">
          <p>Remember to save your changes.</p>

          <button
            type="submit"
            className="primary-btn"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
