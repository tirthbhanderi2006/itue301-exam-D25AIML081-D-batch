import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import ParcelCard from "../components/ParcelCard";
import { useAuth } from "../context/AuthContext";

const MyParcelsPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    const fetchParcels = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/parcels/my");
        setParcels(res.data.data || []);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate("/login");
          return;
        }
        if (err.response?.status === 403) {
          setError(err.response?.data?.message || "Access forbidden.");
          return;
        }
        setError("Unable to load your parcels. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchParcels();
  }, [logout, navigate]);

  const handleCancel = async (trackingId) => {
    if (cancellingId) return;
    setActionFeedback(null);
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    setCancellingId(trackingId);
    try {
      const res = await api.patch(`/parcels/${target._id}/cancel`);
      const updated = res.data.data;
      setParcels((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setActionFeedback({ type: "info", text: `Parcel ${trackingId} cancelled successfully.` });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login");
        return;
      }
      setActionFeedback({
        type: "error",
        text: err.response?.data?.message || "Unable to cancel parcel.",
      });
    } finally {
      setCancellingId(null);
    }
  };

  const counts = {
    All: parcels.length,
    booked: parcels.filter((p) => p.status === "booked").length,
    "in-transit": parcels.filter((p) => p.status === "in-transit").length,
    "out-for-delivery": parcels.filter((p) => p.status === "out-for-delivery").length,
    delivered: parcels.filter((p) => p.status === "delivered").length,
    cancelled: parcels.filter((p) => p.status === "cancelled").length,
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredParcels = parcels.filter((p) => {
    const matchesStatus = statusFilter === "All" || p.status === statusFilter;
    const matchesQuery =
      !normalizedQuery ||
      p.trackingId.toLowerCase().includes(normalizedQuery) ||
      p.destinationCity.toLowerCase().includes(normalizedQuery);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="page-container">
      <div className="page-header row-between">
        <div>
          <span className="calc-kicker">Customer Shipments</span>
          <h1>My Parcels</h1>
          <p>Track delivery stages, filter by status, or cancel booked parcels.</p>
        </div>
        <Link to="/book" className="btn btn-primary btn-sm">
          + Book New Parcel
        </Link>
      </div>

      {!loading && !error && (
        <div className="kpi-strip">
          {[
            { key: "All", label: "Total" },
            { key: "booked", label: "Booked" },
            { key: "in-transit", label: "In Transit" },
            { key: "out-for-delivery", label: "Out for Delivery" },
            { key: "delivered", label: "Delivered" },
            { key: "cancelled", label: "Cancelled" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              className={`kpi-tile ${statusFilter === item.key ? "kpi-tile-active" : ""}`}
              onClick={() => setStatusFilter(item.key)}
            >
              <span className="kpi-label">{item.label}</span>
              <strong className="kpi-val tabular">{counts[item.key]}</strong>
            </button>
          ))}
        </div>
      )}

      <div className="toolbar-row">
        <div className="search-wrap">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by tracking ID or destination city..."
            className="search-input"
            aria-label="Search parcels"
          />
        </div>
        <div className="filter-wrap">
          <label htmlFor="statusFilter">Filter by status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="in-transit">in-transit</option>
            <option value="out-for-delivery">out-for-delivery</option>
            <option value="delivered">delivered</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>
      </div>

      {actionFeedback && (
        <div className={`alert ${actionFeedback.type === "error" ? "alert-error" : "alert-info"}`}>
          {actionFeedback.text}
        </div>
      )}

      {loading && <div className="loading-state">Loading your parcels...</div>}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="empty-state">
          <p>
            No parcels found{statusFilter !== "All" ? ` for status "${statusFilter}"` : ""}.
          </p>
          {parcels.length === 0 && (
            <Link to="/book" className="btn btn-primary btn-sm">
              Book your first parcel
            </Link>
          )}
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyParcelsPage;
