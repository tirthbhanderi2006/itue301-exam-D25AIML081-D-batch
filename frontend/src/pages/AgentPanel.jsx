import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const STATUS_FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];

const STATUS_LABELS = {
  booked: { bg: "#e3f2fd", color: "#1565c0", label: "Booked" },
  "in-transit": { bg: "#fff3e0", color: "#ef6c00", label: "In Transit" },
  "out-for-delivery": { bg: "#f3e5f5", color: "#7b1fa2", label: "Out for Delivery" },
  delivered: { bg: "#e8f5e9", color: "#2e7d32", label: "Delivered" },
  cancelled: { bg: "#f5f5f5", color: "#616161", label: "Cancelled" },
};

const getNextStatus = (currentStatus) => {
  const idx = STATUS_FLOW.indexOf(currentStatus);
  if (idx === -1 || idx >= STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[idx + 1];
};

const AgentPanel = () => {
  const { logout, role } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const loadOperationsData = async () => {
      setLoading(true);
      setError("");
      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          api.get("/hubs"),
          api.get("/parcels"),
        ]);
        setHubs(hubsRes.data.data || []);
        setParcels(parcelsRes.data.data || []);
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate("/");
          return;
        }
        setError(err.response?.data?.message || "Unable to load operations dashboard.");
      } finally {
        setLoading(false);
      }
    };

    loadOperationsData();
  }, [logout, navigate]);

  const handleToggleHub = async (hubId) => {
    if (busyId) return;
    setFeedback(null);
    setBusyId(hubId);
    try {
      const res = await api.patch(`/hubs/${hubId}`);
      const updated = res.data.data;
      setHubs((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setFeedback({
        type: "info",
        text: `${updated.name} is now ${updated.isOperational ? "Operational" : "Not Operational"}.`,
      });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update hub status.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = getNextStatus(parcel.status);
    if (!nextStatus || busyId) return;
    setFeedback(null);
    setBusyId(parcel._id);
    try {
      const res = await api.patch(`/parcels/${parcel._id}/status`, { status: nextStatus });
      const updated = res.data.data;
      setParcels((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setFeedback({
        type: "info",
        text: `Parcel ${updated.trackingId} moved to "${updated.status}".`,
      });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update parcel status.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const filteredParcels = statusFilter === "All"
    ? parcels
    : parcels.filter((p) => p.status === statusFilter);

  return (
    <div className="page-container">
      <div className="page-header row-between">
        <div>
          <h1>{role === "admin" ? "Operations & Admin Panel" : "Agent Panel"}</h1>
          <p>Manage parcel status progression and hub operational status.</p>
        </div>
      </div>

      {feedback && (
        <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-info"}`}>
          {feedback.text}
        </div>
      )}

      {loading && <div className="loading-state">Loading operations dashboard...</div>}
      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && (
        <div className="ops-stack">
          <section className="panel-card">
            <div className="section-header">
              <h2>Hub Control ({hubs.length})</h2>
              <p className="muted">Toggle hub availability (invalidates server cache automatically).</p>
            </div>
            <div className="hub-grid">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-item">
                  <div className="hub-info">
                    <strong>{hub.name}</strong>
                    <span className="muted">{hub.city} - {hub.pincode}</span>
                  </div>
                  <div className="hub-actions">
                    <span className={`status-pill ${hub.isOperational ? "hub-open" : "hub-closed"}`}>
                      {hub.isOperational ? "Operational" : "Closed"}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyId === hub._id}
                      onClick={() => handleToggleHub(hub._id)}
                    >
                      {busyId === hub._id ? "Updating..." : hub.isOperational ? "Disable" : "Enable"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-card">
            <div className="row-between section-header">
              <div>
                <h2>All Parcels ({filteredParcels.length})</h2>
                <p className="muted">Forward-only status flow: booked → in-transit → out-for-delivery → delivered</p>
              </div>
              <div className="filter-wrap">
                <label htmlFor="agentStatusFilter">Filter by status</label>
                <select
                  id="agentStatusFilter"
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

            {filteredParcels.length === 0 ? (
              <div className="empty-state">
                <p>No parcels found{statusFilter !== "All" ? ` for status "${statusFilter}"` : ""}.</p>
              </div>
            ) : (
              <div className="parcel-grid">
                {filteredParcels.map((parcel) => {
                  const badge = STATUS_LABELS[parcel.status] || { bg: "#eee", color: "#333", label: parcel.status };
                  const nextStatus = getNextStatus(parcel.status);
                  return (
                    <div key={parcel._id} className="parcel-card">
                      <div className="parcel-card-header">
                        <div>
                          <span className="tracking-id">{parcel.trackingId}</span>
                          {parcel.serviceType === "express" && <span className="express-tag">EXPRESS</span>}
                        </div>
                        <span className="status-pill" style={{ backgroundColor: badge.bg, color: badge.color }}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="parcel-card-body">
                        <div className="parcel-detail">
                          <span className="detail-label">Customer</span>
                          <span className="detail-value">{parcel.customerId?.name || "N/A"}</span>
                        </div>
                        <div className="parcel-detail">
                          <span className="detail-label">Origin Hub</span>
                          <span className="detail-value">{parcel.originHubId?.city || "N/A"}</span>
                        </div>
                        <div className="parcel-detail">
                          <span className="detail-label">Destination</span>
                          <span className="detail-value">{parcel.destinationCity}</span>
                        </div>
                        <div className="parcel-detail">
                          <span className="detail-label">Weight / Charge</span>
                          <span className="detail-value">{parcel.weightKg} kg · ₹{parcel.charge}</span>
                        </div>
                      </div>
                      {nextStatus && (
                        <div className="parcel-card-footer">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === parcel._id}
                            onClick={() => handleAdvanceStatus(parcel)}
                          >
                            {busyId === parcel._id ? "Updating..." : `Mark ${nextStatus}`}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default AgentPanel;
