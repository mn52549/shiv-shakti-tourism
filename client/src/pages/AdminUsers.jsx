
import { useEffect, useState } from "react";
import api from "../services/api";

function AdminUsers() {
  const [admins, setAdmins] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
  });

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/admins");
      setAdmins(response.data.admins || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load administrators."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.full_name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (form.password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await api.post("/admin/admins", {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      setSuccess(response.data.message || "Administrator created.");
      setForm({
        full_name: "",
        email: "",
        password: "",
      });

      await fetchAdmins();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create administrator."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (admin) => {
    const nextStatus = !admin.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${admin.full_name}'s account?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await api.patch(
        `/admin/admins/${admin.id}/status`,
        { is_active: nextStatus }
      );

      setSuccess(response.data.message || "Admin status updated.");
      await fetchAdmins();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update admin status."
      );
    }
  };

  const filteredAdmins = admins.filter((admin) => {
    const query = search.toLowerCase();

    return (
      String(admin.id).includes(query) ||
      admin.full_name?.toLowerCase().includes(query) ||
      admin.email?.toLowerCase().includes(query) ||
      admin.role?.toLowerCase().includes(query)
    );
  });

  const activeCount = admins.filter((admin) => admin.is_active).length;
  const inactiveCount = admins.length - activeCount;

  return (
    <div className="admin-users-page">
      <div className="admin-users-header">
        <div>
          <h1>Admin User Management</h1>
          <p>Manage administrator accounts and access.</p>
        </div>

        <button
          type="button"
          className="admin-users-refresh"
          onClick={fetchAdmins}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && <div className="admin-users-alert error">{error}</div>}
      {success && <div className="admin-users-alert success">{success}</div>}

      <div className="admin-users-stats">
        <div className="admin-users-stat-card">
          <span>Total Administrators</span>
          <strong>{admins.length}</strong>
        </div>

        <div className="admin-users-stat-card">
          <span>Active Administrators</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="admin-users-stat-card">
          <span>Inactive Administrators</span>
          <strong>{inactiveCount}</strong>
        </div>
      </div>

      <div className="admin-users-create-card">
        <h2>Create New Administrator</h2>
        <p>Create a separate login account for another administrator.</p>

        <form onSubmit={handleCreateAdmin}>
          <div className="admin-users-form-grid">
            <div className="admin-users-field">
              <label htmlFor="admin-full-name">Full Name</label>
              <input
                id="admin-full-name"
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Enter full name"
                minLength={2}
                maxLength={150}
                required
              />
            </div>

            <div className="admin-users-field">
              <label htmlFor="admin-email">Email Address</label>
              <input
                id="admin-email"
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="admin@example.com"
                maxLength={150}
                required
              />
            </div>

            <div className="admin-users-field">
              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 12 characters"
                minLength={12}
                maxLength={72}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="admin-users-create-button"
            disabled={submitting}
          >
            {submitting ? "Creating..." : "Create Administrator"}
          </button>
        </form>
      </div>

      <div className="admin-users-table-card">
        <div className="admin-users-table-header">
          <div>
            <h2>All Administrators</h2>
            <p>View and manage existing admin accounts.</p>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or ID..."
            className="admin-users-search"
          />
        </div>

        {loading ? (
          <p className="admin-users-message">Loading administrators...</p>
        ) : filteredAdmins.length === 0 ? (
          <p className="admin-users-message">No administrators found.</p>
        ) : (
          <div className="admin-users-table-wrapper">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredAdmins.map((admin) => (
                  <tr key={admin.id}>
                    <td>#{admin.id}</td>
                    <td>{admin.full_name}</td>
                    <td>{admin.email}</td>
                    <td>
                      <span className="admin-users-role">
                        {admin.role}
                      </span>
                    </td>
                    <td>
                      {admin.created_at
                        ? new Date(admin.created_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`admin-users-status ${
                          admin.is_active ? "active" : "inactive"
                        }`}
                      >
                        {admin.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`admin-users-status-button ${
                          admin.is_active ? "deactivate" : "activate"
                        }`}
                        onClick={() => toggleStatus(admin)}
                      >
                        {admin.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminUsers;
