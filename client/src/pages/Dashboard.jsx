import { useEffect, useState } from "react";
import {
  CalendarCheck,
  Users,
  CarFront,
  Map,
  IndianRupee,
  Clock,
  ArrowUpRight,
} from "lucide-react";

import api from "../services/api";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/admin/dashboard")
      .then((response) => {
        setData(response.data.dashboard);
      })
      .catch((err) => {
        setError(
          err.response?.data?.message ||
          "Unable to load dashboard statistics."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const stats = [
    {
      title: "Total Bookings",
      value: data?.total_bookings ?? 0,
      icon: CalendarCheck,
      color: "blue",
    },
    {
      title: "Total Customers",
      value: data?.total_customers ?? 0,
      icon: Users,
      color: "green",
    },
    {
      title: "Active Vehicles",
      value: data?.active_vehicles ?? 0,
      icon: CarFront,
      color: "orange",
    },
    {
      title: "Active River Trips",
      value: data?.active_trips ?? 0,
      icon: Map,
      color: "purple",
    },
  ];

  return (
    <div className="dashboard-page">

      <div className="page-heading">
        <div>
          <span className="page-eyebrow">OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>Manage your river trip business from one place.</p>
        </div>

        <div className="today-date">
          {new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
      </div>

      {loading && (
        <div className="loading-card">
          Loading dashboard...
        </div>
      )}

      {error && (
        <div className="dashboard-error">
          {error}
          <button onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="stats-grid">

            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div className="stat-card" key={item.title}>
                  <div className={`stat-icon ${item.color}`}>
                    <Icon size={23} />
                  </div>

                  <div className="stat-title">
                    {item.title}
                  </div>

                  <div className="stat-value">
                    {Number(item.value).toLocaleString("en-IN")}
                  </div>

                  <div className="stat-bottom">
                    <span>Current total</span>
                    <ArrowUpRight size={16} />
                  </div>
                </div>
              );
            })}

          </div>

          <div className="dashboard-grid">

            <div className="dashboard-panel revenue-panel">
              <div className="panel-heading">
                <div>
                  <h2>Total Revenue</h2>
                  <p>Completed trips only</p>
                </div>

                <div className="panel-icon">
                  <IndianRupee size={22} />
                </div>
              </div>

              <div className="revenue-value">
                ₹{Number(data.total_revenue || 0).toLocaleString("en-IN")}
              </div>

              <span className="revenue-caption">
                Total recorded completed-trip revenue
              </span>
            </div>

            <div className="dashboard-panel pending-panel">
              <div className="panel-heading">
                <div>
                  <h2>Pending Bookings</h2>
                  <p>Requests awaiting confirmation</p>
                </div>

                <div className="panel-icon pending-icon">
                  <Clock size={22} />
                </div>
              </div>

              <div className="revenue-value">
                {data.pending_bookings}
              </div>

              <span className="revenue-caption">
                Requires admin attention
              </span>
            </div>

          </div>
        </>
      )}

      <div className="dashboard-note">
        <div className="note-icon">
          <CarFront size={25} />
        </div>

        <div>
          <h3>Shiv Shakti Tourism</h3>
          <p>
            Your central management system for driver-operated
            river trips and vehicle bookings.
          </p>
        </div>
      </div>

    </div>
  );
}