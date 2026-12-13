import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { MessageCircle } from "lucide-react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "driver_assigned",
  "trip_started",
  "completed",
  "cancelled",
];

function formatStatus(status) {
  return (status || "pending")
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(date) {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "—";

  return value.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatPrice(price) {
  if (price === null || price === undefined || price === "") {
    return "Not set";
  }

  return `₹${Number(price).toLocaleString("en-IN")}`;
}

function getLocalDateKey(date) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getWhatsAppLink(phone, booking) {
  let number = String(phone || "").replace(/\D/g, "");

  if (number.length === 10) {
    number = `91${number}`;
  } else if (number.length === 11 && number.startsWith("0")) {
    number = `91${number.slice(1)}`;
  }

  if (!number) return "";

  const message = `Hello ${booking.customer_name || ""},

Regarding your booking ${booking.booking_code || `#${booking.id}`} with Shiv Shakti Tourism.

Please let us know if you need any assistance.

Thank you.`;

  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function getPeriodLabel(period, startDate, endDate) {
  const labels = {
    all: "All Bookings",
    today: "Today",
    last7: "Last 7 Days",
    last30: "Last 30 Days",
    month: "This Month",
  };

  if (period === "custom") {
    return `Custom Range: ${startDate || "Start"} to ${endDate || "End"}`;
  }

  return labels[period] || "All Bookings";
}

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedBooking, setSelectedBooking] = useState(null);

  const [priceInput, setPriceInput] = useState("");
  const [savingPrice, setSavingPrice] = useState(false);

  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [vehicleInput, setVehicleInput] = useState("");
  const [savingVehicle, setSavingVehicle] = useState(false);

  // FETCH BOOKINGS
  async function fetchBookings() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/bookings");

      if (response.data.success === false) {
        throw new Error(response.data.message);
      }

      setBookings(
        Array.isArray(response.data.bookings)
          ? response.data.bookings
          : []
      );
    } catch (err) {
      console.error("Fetch bookings:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to fetch bookings."
      );
    } finally {
      setLoading(false);
    }
  }

  // FETCH VEHICLES AND THEIR AVAILABILITY
  async function fetchVehicles() {
    try {
      const response = await api.get("/admin/vehicles");

      if (response.data.success === false) {
        throw new Error(response.data.message);
      }

      setVehicles(
        Array.isArray(response.data.vehicles)
          ? response.data.vehicles
          : []
      );
    } catch (err) {
      console.error("Fetch vehicles:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to fetch vehicle availability."
      );
    }
  }

  useEffect(() => {
    fetchBookings();
    fetchVehicles();
  }, []);

  // OPEN BOOKING MODAL
  function openBooking(booking) {
    setSelectedBooking(booking);

    setPriceInput(
      booking.final_amount === null ||
      booking.final_amount === undefined
        ? ""
        : String(booking.final_amount)
    );

    setVehicleInput(
      booking.vehicle_id ? String(booking.vehicle_id) : ""
    );

    setMessage("");
    setError("");
  }

  // SAVE FINAL PRICE
  async function savePrice() {
    if (!selectedBooking) return;

    if (priceInput.trim() === "") {
      setError("Please enter a final booking price.");
      return;
    }

    const amount = Number(priceInput);

    if (!Number.isFinite(amount) || amount < 0) {
      setError("Please enter a valid non-negative price.");
      return;
    }

    setSavingPrice(true);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/admin/bookings/${selectedBooking.id}/price`,
        { final_amount: amount }
      );

      if (response.data.success === false) {
        throw new Error(response.data.message);
      }

      const updatedBooking = response.data.booking;

      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === selectedBooking.id
            ? { ...booking, ...updatedBooking }
            : booking
        )
      );

      setSelectedBooking((previous) => ({
        ...previous,
        ...updatedBooking,
      }));

      setMessage("Final booking price saved successfully.");
    } catch (err) {
      console.error("Save booking price:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save booking price."
      );
    } finally {
      setSavingPrice(false);
    }
  }

  // ASSIGN, CHANGE OR REMOVE VEHICLE
  async function saveVehicleAssignment() {
    if (!selectedBooking) return;

    const isTerminal = ["completed", "cancelled"].includes(
      selectedBooking.status
    );

    if (isTerminal) {
      setError(
        "Vehicles cannot be assigned to completed or cancelled bookings."
      );
      return;
    }

    const newVehicleId = vehicleInput
      ? Number(vehicleInput)
      : null;

    const currentVehicleId = selectedBooking.vehicle_id
      ? Number(selectedBooking.vehicle_id)
      : null;

    if (newVehicleId === currentVehicleId) {
      setMessage("No changes were made to the vehicle assignment.");
      setError("");
      return;
    }

    setSavingVehicle(true);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/admin/bookings/${selectedBooking.id}/vehicle`,
        { vehicle_id: newVehicleId }
      );

      if (response.data.success === false) {
        throw new Error(response.data.message);
      }

      const updatedBooking = response.data.booking;

      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === selectedBooking.id
            ? { ...booking, ...updatedBooking }
            : booking
        )
      );

      setSelectedBooking((previous) => ({
        ...previous,
        ...updatedBooking,
      }));

      setVehicleInput(
        updatedBooking.vehicle_id
          ? String(updatedBooking.vehicle_id)
          : ""
      );

      setMessage(response.data.message || "Vehicle assignment updated.");

      // Refresh availability across all vehicles
      await fetchVehicles();
    } catch (err) {
      console.error(
        "Save vehicle assignment:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to update vehicle assignment."
      );

      // Refresh availability in case another admin assigned a vehicle
      await fetchVehicles();
    } finally {
      setSavingVehicle(false);
    }
  }

  // UPDATE BOOKING STATUS
  async function updateStatus(newStatus) {
    if (!selectedBooking || !newStatus) return;

    setUpdatingStatus(true);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/admin/bookings/${selectedBooking.id}/status`,
        { status: newStatus }
      );

      if (response.data.success === false) {
        throw new Error(response.data.message);
      }

      const updatedBooking = response.data.booking;

      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === selectedBooking.id
            ? { ...booking, ...updatedBooking }
            : booking
        )
      );

      setSelectedBooking((previous) => ({
        ...previous,
        ...updatedBooking,
      }));

      setMessage("Booking status updated successfully.");

      // Completed/cancelled bookings release their vehicles automatically
      await fetchVehicles();
    } catch (err) {
      console.error("Update status:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to update booking status."
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

  // AVAILABLE VEHICLES FOR THE SELECTED BOOKING
  const availableVehicles = vehicles.filter((vehicle) => {
    const isCurrentVehicle =
      selectedBooking &&
      String(vehicle.id) === String(selectedBooking.vehicle_id);

    // Keep the current assignment visible, even if the vehicle
    // has since been marked inactive.
    if (isCurrentVehicle) {
      return true;
    }

    return (
      vehicle.is_active === true &&
      vehicle.is_available === true
    );
  });

  const isTerminalBooking =
    selectedBooking &&
    ["completed", "cancelled"].includes(selectedBooking.status);

  // FILTER BOOKINGS
  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();

    const today = new Date();
    const todayKey = getLocalDateKey(today);

    const rangeStart = new Date(today);
    rangeStart.setHours(0, 0, 0, 0);

    if (dateFilter === "last7") {
      rangeStart.setDate(rangeStart.getDate() - 6);
    } else if (dateFilter === "last30") {
      rangeStart.setDate(rangeStart.getDate() - 29);
    } else if (dateFilter === "month") {
      rangeStart.setDate(1);
    }

    const rangeStartKey = getLocalDateKey(rangeStart);

    return bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === "all" ||
        booking.status === statusFilter;

      const text = [
        booking.id,
        booking.booking_code,
        booking.customer_name,
        booking.customer_phone,
        booking.trip_name,
        booking.pickup_location,
        booking.destination,
        booking.vehicle_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || text.includes(query);

      const inquiryDate = getLocalDateKey(booking.created_at);

      let matchesDate = true;

      if (dateFilter !== "all") {
        if (!inquiryDate) {
          matchesDate = false;
        } else if (dateFilter === "today") {
          matchesDate = inquiryDate === todayKey;
        } else if (
          dateFilter === "last7" ||
          dateFilter === "last30" ||
          dateFilter === "month"
        ) {
          matchesDate =
            inquiryDate >= rangeStartKey &&
            inquiryDate <= todayKey;
        } else if (dateFilter === "custom") {
          if (startDate && inquiryDate < startDate) {
            matchesDate = false;
          }

          if (endDate && inquiryDate > endDate) {
            matchesDate = false;
          }
        }
      }

      return matchesStatus && matchesSearch && matchesDate;
    });
  }, [
    bookings,
    search,
    statusFilter,
    dateFilter,
    startDate,
    endDate,
  ]);

  const pendingCount = bookings.filter(
    (booking) => booking.status === "pending"
  ).length;

  const pricedCount = bookings.filter(
    (booking) =>
      booking.final_amount !== null &&
      booking.final_amount !== undefined
  ).length;

  // EXPORT HELPERS
  function getExportRows() {
    if (filteredBookings.length === 0) {
      alert("No bookings found for the selected filters.");
      return null;
    }

    if (
      dateFilter === "custom" &&
      startDate &&
      endDate &&
      startDate > endDate
    ) {
      alert("Start date cannot be after end date.");
      return null;
    }

    return filteredBookings;
  }

  function getExportData(rows) {
    return rows.map((booking) => ({
      "Booking Code": booking.booking_code || `#${booking.id}`,
      "Customer Name": booking.customer_name || "",
      "Phone": booking.customer_phone || "",
      "Trip Type":
        booking.trip_type === "custom" ? "Custom Trip" : "Package",
      "Trip Name": booking.trip_name || "Custom Trip",
      "Pickup Location": booking.pickup_location || "",
      "Destination": booking.destination || "",
      "Travel Date": formatDate(booking.travel_date),
      "Return Date": formatDate(booking.return_date),
      "Trip Duration (Days)": booking.trip_days || "",
      "Passengers": booking.passengers ?? "",
      "Vehicle": booking.vehicle_name || "Not assigned",
      "Status": formatStatus(booking.status),
      "Estimated Quote": booking.estimated_quote ?? "",
      "Final Price": booking.final_amount ?? "",
      "Inquiry Date": formatDate(booking.created_at),
      "Customer Note": booking.customer_note || "",
    }));
  }

  // EXPORT EXCEL
  function exportExcel() {
    const rows = getExportRows();

    if (!rows) return;

    try {
      const worksheet = XLSX.utils.json_to_sheet(getExportData(rows));

      worksheet["!cols"] = [
        { wch: 20 },
        { wch: 22 },
        { wch: 16 },
        { wch: 16 },
        { wch: 22 },
        { wch: 22 },
        { wch: 22 },
        { wch: 16 },
        { wch: 16 },
        { wch: 16 },
        { wch: 12 },
        { wch: 20 },
        { wch: 18 },
        { wch: 16 },
        { wch: 16 },
        { wch: 18 },
        { wch: 35 },
      ];

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Booking Inquiries"
      );

      const fileName = `Shiv_Shakti_Bookings_${getLocalDateKey(
        new Date()
      )}.xlsx`;

      XLSX.writeFile(workbook, fileName);

      setMessage("Excel report downloaded successfully.");
      setError("");
    } catch (err) {
      console.error("Excel export error:", err);
      setError("Unable to generate Excel report.");
    }
  }

  // EXPORT PDF
  function exportPDF() {
    const rows = getExportRows();

    if (!rows) return;

    try {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      const periodLabel = getPeriodLabel(
        dateFilter,
        startDate,
        endDate
      );

      doc.setFontSize(18);
      doc.text("Shiv Shakti Tourism", 14, 15);

      doc.setFontSize(11);
      doc.text("Booking Inquiry Report", 14, 22);

      doc.setFontSize(9);
      doc.text(`Period: ${periodLabel}`, 14, 29);
      doc.text(`Total Bookings: ${rows.length}`, 14, 35);
      doc.text(
        `Generated: ${new Date().toLocaleString("en-IN")}`,
        14,
        41
      );

      const tableRows = rows.map((booking) => [
        booking.booking_code || `#${booking.id}`,
        booking.customer_name || "",
        booking.customer_phone || "",
        booking.trip_type === "custom" ? "Custom" : "Package",
        booking.pickup_location || "",
        booking.destination || "",
        formatDate(booking.travel_date),
        formatDate(booking.return_date),
        booking.trip_days || "—",
        booking.passengers ?? "",
        formatStatus(booking.status),
        booking.final_amount !== null &&
        booking.final_amount !== undefined
          ? `Rs. ${Number(booking.final_amount).toLocaleString("en-IN")}`
          : "Not set",
        formatDate(booking.created_at),
      ]);

      autoTable(doc, {
        startY: 47,
        head: [[
          "Booking",
          "Customer",
          "Phone",
          "Type",
          "Pickup",
          "Destination",
          "Travel Date",
          "Return Date",
          "Days",
          "People",
          "Status",
          "Final Price",
          "Inquiry Date",
        ]],
        body: tableRows,
        theme: "grid",
        styles: {
          fontSize: 7,
          cellPadding: 2,
          overflow: "linebreak",
        },
        headStyles: {
          fontSize: 7,
          fontStyle: "bold",
        },
        margin: {
          left: 10,
          right: 10,
        },
      });

      const fileName = `Shiv_Shakti_Bookings_${getLocalDateKey(
        new Date()
      )}.pdf`;

      doc.save(fileName);

      setMessage("PDF report downloaded successfully.");
      setError("");
    } catch (err) {
      console.error("PDF export error:", err);
      setError("Unable to generate PDF report.");
    }
  }

  return (
    <div className="bookings-page">
      <div className="bookings-header">
        <div>
          <h1>Booking Inquiries</h1>
          <p>Review customer inquiries and manage final trip prices.</p>
        </div>

        <button
          type="button"
          className="booking-refresh-button"
          onClick={() => {
            fetchBookings();
            fetchVehicles();
          }}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {error && (
        <div className="booking-alert booking-error">{error}</div>
      )}

      {message && (
        <div className="booking-alert booking-success">{message}</div>
      )}

      <div className="booking-stats">
        <div className="booking-stat-card">
          <span>Total Inquiries</span>
          <strong>{bookings.length}</strong>
        </div>

        <div className="booking-stat-card">
          <span>Pending Inquiries</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="booking-stat-card">
          <span>Prices Set</span>
          <strong>{pricedCount}</strong>
        </div>

        <div className="booking-stat-card">
          <span>Prices Not Set</span>
          <strong>{bookings.length - pricedCount}</strong>
        </div>
      </div>

      <div className="booking-toolbar">
        <input
          type="text"
          placeholder="Search booking, customer, phone or destination..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All Statuses</option>

          {BOOKING_STATUSES.map((status) => (
            <option key={status} value={status}>
              {formatStatus(status)}
            </option>
          ))}
        </select>
      </div>

      <div className="booking-export-panel">
        <div className="booking-export-heading">
          <h3>Export Booking Reports</h3>
          <p>
            Filter by inquiry date, then download the matching records.
          </p>
        </div>

        <div className="booking-export-controls">
          <div className="booking-date-filter">
            <label htmlFor="booking-date-filter">
              Inquiry Date Period
            </label>

            <select
              id="booking-date-filter"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
            >
              <option value="all">All Bookings</option>
              <option value="today">Today</option>
              <option value="last7">Last 7 Days</option>
              <option value="last30">Last 30 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {dateFilter === "custom" && (
            <div className="booking-custom-date-fields">
              <div>
                <label htmlFor="booking-start-date">From</label>
                <input
                  id="booking-start-date"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                />
              </div>

              <div>
                <label htmlFor="booking-end-date">To</label>
                <input
                  id="booking-end-date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                />
              </div>
            </div>
          )}

          <div className="booking-export-buttons">
            <button
              type="button"
              className="booking-excel-button"
              onClick={exportExcel}
              disabled={loading || filteredBookings.length === 0}
            >
              Download Excel
            </button>

            <button
              type="button"
              className="booking-pdf-button"
              onClick={exportPDF}
              disabled={loading || filteredBookings.length === 0}
            >
              Download PDF
            </button>
          </div>
        </div>

        <p className="booking-export-count">
          {filteredBookings.length} matching booking(s) ready to export.
          Search and status filters are also applied.
        </p>
      </div>

      <div className="booking-table-container">
        {loading ? (
          <div className="booking-empty">Loading inquiries...</div>
        ) : filteredBookings.length === 0 ? (
          <div className="booking-empty">No inquiries found.</div>
        ) : (
          <table className="booking-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Customer</th>
                <th>Journey</th>
                <th>Travel Date</th>
                <th>Passengers</th>
                <th>Final Price</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map((booking) => (
                <tr key={booking.id}>
                  <td>
                    <strong>
                      {booking.booking_code || `#${booking.id}`}
                    </strong>
                  </td>

                  <td>
                    <strong>{booking.customer_name || "Unknown"}</strong>

                    <div className="booking-customer-contact">
                      <small>{booking.customer_phone || "—"}</small>

                      {booking.customer_phone && (
                        <a
                          href={getWhatsAppLink(
                            booking.customer_phone,
                            booking
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="booking-whatsapp-button"
                          title="Chat on WhatsApp"
                        >
                          <MessageCircle size={16} />
                        </a>
                      )}
                    </div>
                  </td>

                  <td>
                    <strong>{booking.pickup_location}</strong>
                    <small>To: {booking.destination}</small>
                  </td>

                  <td>{formatDate(booking.travel_date)}</td>

                  <td>{booking.passengers}</td>

                  <td>
                    <strong>{formatPrice(booking.final_amount)}</strong>
                  </td>

                  <td>
                    <span
                      className={`booking-status status-${booking.status}`}
                    >
                      {formatStatus(booking.status)}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="booking-view-button"
                      onClick={() => openBooking(booking)}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="booking-results-count">
        Showing {filteredBookings.length} of {bookings.length} inquiries
      </p>

      {selectedBooking && (
        <div
          className="booking-modal-overlay"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="booking-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="booking-modal-header">
              <div>
                <h2>
                  {selectedBooking.booking_code ||
                    `Booking #${selectedBooking.id}`}
                </h2>
                <p>Manage customer inquiry, vehicle and final price</p>
              </div>

              <button
                type="button"
                className="booking-modal-close"
                onClick={() => setSelectedBooking(null)}
              >
                ×
              </button>
            </div>

            <div className="booking-details-grid">
              <div>
                <span>Customer</span>
                <strong>{selectedBooking.customer_name || "—"}</strong>
              </div>

              <div>
                <span>Phone</span>
                <strong>{selectedBooking.customer_phone || "—"}</strong>
              </div>

              <div>
                <span>Trip Type</span>
                <strong>
                  {selectedBooking.trip_type === "custom"
                    ? "Custom Trip"
                    : "Package"}
                </strong>
              </div>

              <div>
                <span>Trip</span>
                <strong>{selectedBooking.trip_name || "Custom Trip"}</strong>
              </div>

              <div>
                <span>Pickup Location</span>
                <strong>{selectedBooking.pickup_location || "—"}</strong>
              </div>

              <div>
                <span>Destination</span>
                <strong>{selectedBooking.destination || "—"}</strong>
              </div>

              {selectedBooking.trip_type === "custom" && (
                <div>
                  <span>Trip Duration</span>
                  <strong>
                    {selectedBooking.trip_days
                      ? `${selectedBooking.trip_days} Days`
                      : "—"}
                  </strong>
                </div>
              )}

              <div>
                <span>Travel Date</span>
                <strong>{formatDate(selectedBooking.travel_date)}</strong>
              </div>

              <div>
                <span>Return Date</span>
                <strong>{formatDate(selectedBooking.return_date)}</strong>
              </div>

              <div>
                <span>Passengers</span>
                <strong>{selectedBooking.passengers ?? "—"}</strong>
              </div>

              <div>
                <span>Vehicle</span>
                <strong>
                  {selectedBooking.vehicle_name || "Not assigned"}
                </strong>
              </div>

              <div>
                <span>Booking Status</span>
                <strong>{formatStatus(selectedBooking.status)}</strong>
              </div>

              <div>
                <span>Customer Note</span>
                <strong>{selectedBooking.customer_note || "No note"}</strong>
              </div>

              <div>
                <span>Inquiry Date</span>
                <strong>{formatDate(selectedBooking.created_at)}</strong>
              </div>

              <div>
                <span>Estimated Quote</span>
                <strong>{formatPrice(selectedBooking.estimated_quote)}</strong>
              </div>

              <div>
                <span>Final Price</span>
                <strong>{formatPrice(selectedBooking.final_amount)}</strong>
              </div>
            </div>

            {/* VEHICLE ASSIGNMENT */}
            <div className="booking-vehicle-editor">
              <h3>Vehicle Assignment</h3>
              <p>
                Assign an available vehicle to this booking. A vehicle
                assigned to another active booking cannot be selected.
              </p>

              <label htmlFor="booking-vehicle">
                Select Vehicle
              </label>

              <select
                id="booking-vehicle"
                value={vehicleInput}
                onChange={(event) => setVehicleInput(event.target.value)}
                disabled={savingVehicle || isTerminalBooking}
              >
                <option value="">No vehicle assigned</option>

                {availableVehicles.map((vehicle) => {
                  const isCurrentVehicle =
                    String(vehicle.id) ===
                    String(selectedBooking.vehicle_id);

                  return (
                    <option key={vehicle.id} value={String(vehicle.id)}>
                      {vehicle.name}
                      {vehicle.category ? ` - ${vehicle.category}` : ""}
                      {vehicle.seats ? ` - ${vehicle.seats} Seats` : ""}
                      {isCurrentVehicle
                        ? " (Currently Assigned)"
                        : " (Available)"}
                    </option>
                  );
                })}
              </select>

              {isTerminalBooking && (
                <small>
                  This booking is {formatStatus(selectedBooking.status)}.
                  Vehicle assignment is locked.
                </small>
              )}

              {!isTerminalBooking && (
                <button
                  type="button"
                  className="booking-save-vehicle-button"
                  onClick={saveVehicleAssignment}
                  disabled={
                    savingVehicle ||
                    String(vehicleInput || "") ===
                      String(selectedBooking.vehicle_id || "")
                  }
                >
                  {savingVehicle
                    ? "Saving Vehicle..."
                    : "Save Vehicle Assignment"}
                </button>
              )}
            </div>

            {/* PRICE MANAGEMENT */}
            <div className="booking-price-editor">
              <h3>Admin Price Management</h3>
              <p>Set or revise the final trip price for this inquiry.</p>

              <label htmlFor="final-booking-price">
                Final Booking Price (₹)
              </label>

              <input
                id="final-booking-price"
                type="number"
                min="0"
                step="0.01"
                placeholder="Enter final trip price"
                value={priceInput}
                onChange={(event) => setPriceInput(event.target.value)}
              />

              <button
                type="button"
                className="booking-save-price-button"
                onClick={savePrice}
                disabled={savingPrice}
              >
                {savingPrice ? "Saving Price..." : "Save Final Price"}
              </button>
            </div>

            {/* STATUS MANAGEMENT */}
            <div className="booking-status-editor">
              <label htmlFor="booking-status">Booking Status</label>

              <select
                id="booking-status"
                value={selectedBooking.status || "pending"}
                disabled={updatingStatus}
                onChange={(event) => updateStatus(event.target.value)}
              >
                {BOOKING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatStatus(status)}
                  </option>
                ))}
              </select>

              {updatingStatus && <small>Updating status...</small>}
            </div>

            <div className="booking-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
