import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const BookParcelPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state?.prefill;

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [form, setForm] = useState({
    originHubId: prefill?.originHubId || "",
    destinationCity: prefill?.destinationCity || "",
    weightKg: prefill?.weightKg || "",
    serviceType: prefill?.serviceType || "standard",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    const fetchHubs = async () => {
      try {
        const res = await api.get("/hubs");
        setHubs(res.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load hubs. Please refresh.");
      } finally {
        setHubsLoading(false);
      }
    };
    fetchHubs();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setBookedParcel(null);
  };

  const weight = Number(form.weightKg);
  const isWeightValid = form.weightKg !== "" && Number.isFinite(weight) && weight > 0;
  const estimate = isWeightValid
    ? Math.round((50 + 20 * weight) * (form.serviceType === "express" ? 1.5 : 1))
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBookedParcel(null);
    setLoading(true);
    try {
      const res = await api.post("/parcels", {
        originHubId: form.originHubId,
        destinationCity: form.destinationCity.trim(),
        weightKg: Number(form.weightKg),
        serviceType: form.serviceType,
      });
      setBookedParcel(res.data?.data || null);
      setForm({ originHubId: "", destinationCity: "", weightKg: "", serviceType: "standard" });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/login");
        return;
      }
      const msg = err.response?.data?.message || "Failed to book parcel.";
      const details = err.response?.data?.errors;
      setError(details ? `${msg} ${details.join(" ")}` : msg);
    } finally {
      setLoading(false);
    }
  };

  const selectedHub = hubs.find((h) => h._id === form.originHubId);

  return (
    <div className="page-container">
      <div className="page-header">
        <span className="calc-kicker">New Shipment</span>
        <h1>Book a Parcel</h1>
        <p>Select an operational origin hub, enter parcel weight, and lock your shipment charge.</p>
      </div>

      <div className="book-layout">
        <div className="form-card">
          {error && <div className="alert alert-error">{error}</div>}
          {bookedParcel && (
            <div className="alert alert-success booking-success">
              <div>
                <strong>Parcel booked successfully.</strong>{" "}
                Tracking ID: <code className="tracking-inline">{bookedParcel.trackingId}</code>
              </div>
              <Link to="/my-parcels" className="btn btn-secondary btn-sm">
                View in My Parcels
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="originHubId">Origin Hub</label>
                <select
                  id="originHubId"
                  name="originHubId"
                  value={form.originHubId}
                  onChange={handleChange}
                  required
                  disabled={hubsLoading}
                >
                  <option value="">{hubsLoading ? "Loading hubs..." : "Select origin hub"}</option>
                  {hubs.map((hub) => (
                    <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                      {hub.name} - {hub.city} ({hub.pincode}) {hub.isOperational ? "" : "[Not Operational]"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="destinationCity">Destination City</label>
                <input
                  id="destinationCity"
                  name="destinationCity"
                  type="text"
                  value={form.destinationCity}
                  onChange={handleChange}
                  placeholder="e.g. Surat, Mumbai, Rajkot"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <div className="label-row">
                <label htmlFor="weightKg">Weight (kg)</label>
                <span className="mono-badge">Allowed: 0.1 – 30 kg</span>
              </div>
              <div className="weight-combo">
                <input
                  type="range"
                  min="0.5"
                  max="30"
                  step="0.5"
                  value={isWeightValid ? Math.min(30, weight) : 0.5}
                  onChange={(e) => {
                    setForm({ ...form, weightKg: e.target.value });
                    setError("");
                    setBookedParcel(null);
                  }}
                  className="weight-slider"
                  aria-label="Parcel weight slider"
                />
                <input
                  id="weightKg"
                  name="weightKg"
                  type="number"
                  min="0.1"
                  max="30"
                  step="0.1"
                  value={form.weightKg}
                  onChange={handleChange}
                  placeholder="e.g. 2.5"
                  className="weight-num"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <div className="segmented">
                <button
                  type="button"
                  className={`seg-btn ${form.serviceType === "standard" ? "seg-active" : ""}`}
                  onClick={() => setForm({ ...form, serviceType: "standard" })}
                >
                  <span>Standard</span>
                  <small>Regular transit · 1.0× rate</small>
                </button>
                <button
                  type="button"
                  className={`seg-btn ${form.serviceType === "express" ? "seg-active" : ""}`}
                  onClick={() => setForm({ ...form, serviceType: "express" })}
                >
                  <span>Express</span>
                  <small>Priority dispatch · 1.5× rate</small>
                </button>
              </div>
              <select
                id="serviceType"
                name="serviceType"
                value={form.serviceType}
                onChange={handleChange}
                className="sr-only-select"
                aria-hidden="true"
                tabIndex={-1}
              >
                <option value="standard">Standard</option>
                <option value="express">Express</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Booking Shipment..." : "Confirm & Book Parcel"}
            </button>
          </form>
        </div>

        <aside className="receipt-card">
          <span className="calc-kicker">Fare Summary</span>
          <h2>Shipment Quote</h2>
          <dl className="receipt-list">
            <div className="receipt-row">
              <dt>Origin Hub</dt>
              <dd>{selectedHub ? `${selectedHub.city} (${selectedHub.pincode})` : "Not selected"}</dd>
            </div>
            <div className="receipt-row">
              <dt>Destination</dt>
              <dd>{form.destinationCity.trim() || "—"}</dd>
            </div>
            <div className="receipt-row">
              <dt>Base Handling</dt>
              <dd className="tabular">₹50</dd>
            </div>
            <div className="receipt-row">
              <dt>Weight Charge ({isWeightValid ? weight : 0} kg × ₹20)</dt>
              <dd className="tabular">₹{isWeightValid ? Math.round(20 * weight) : 0}</dd>
            </div>
            <div className="receipt-row">
              <dt>Service Multiplier</dt>
              <dd>{form.serviceType === "express" ? "1.5× (Express)" : "1.0× (Standard)"}</dd>
            </div>
          </dl>
          <div className="estimate-box">
            <span className="estimate-label">Estimated charge:</span>
            <span className="estimate-value tabular">₹{estimate}</span>
          </div>
          <p className="muted receipt-note">
            Final charge and unique SP tracking ID are computed and locked on the server upon confirmation.
          </p>
        </aside>
      </div>
    </div>
  );
};

export default BookParcelPage;
