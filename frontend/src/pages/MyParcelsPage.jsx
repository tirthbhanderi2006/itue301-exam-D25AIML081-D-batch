import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  const [actionMsg, setActionMsg] = useState("");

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
          navigate("/");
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
    setActionMsg("");
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    try {
      const res = await api.patch(`/parcels/${target._id}/cancel`);
      const updated = res.data.data;
      setParcels((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setActionMsg(`Parcel ${trackingId} cancelled successfully.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setActionMsg(err.response?.data?.message || "Unable to cancel parcel.");
    }
  };

  const filteredParcels = statusFilter === "All"
    ? parcels
    : parcels.filter((p) => p.status === statusFilter);

  return (
    <div className="page-container">
      <div className="page-header row-between">
        <div>
          <h1>My Parcels</h1>
          <p>Track and manage your booked parcels.</p>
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

      {actionMsg && <div className="alert alert-info">{actionMsg}</div>}

      {loading && <div className="loading-state">Loading your parcels...</div>}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="empty-state">
          <p>No parcels found{statusFilter !== "All" ? ` for status "${statusFilter}"` : ""}.</p>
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
