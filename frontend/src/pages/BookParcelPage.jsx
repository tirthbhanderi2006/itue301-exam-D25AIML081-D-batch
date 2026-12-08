import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const BookParcelPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [form, setForm] = useState({
    originHubId: "",
    destinationCity: "",
    weightKg: "",
    serviceType: "standard",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchHubs = async () => {
      try {
        const res = await api.get("/hubs");
        setHubs(res.data.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load hubs. Please refresh.");
      }
    };
    fetchHubs();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setSuccess("");
  };

  const weight = Number(form.weightKg);
  const isWeightValid = form.weightKg !== "" && Number.isFinite(weight) && weight > 0;
  const estimate = isWeightValid
    ? Math.round((50 + 20 * weight) * (form.serviceType === "express" ? 1.5 : 1))
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await api.post("/parcels", {
        originHubId: form.originHubId,
        destinationCity: form.destinationCity.trim(),
        weightKg: Number(form.weightKg),
        serviceType: form.serviceType,
      });
      const trackingId = res.data?.data?.trackingId;
      setSuccess(`Parcel booked successfully! Tracking ID: ${trackingId}`);
      setForm({ originHubId: "", destinationCity: "", weightKg: "", serviceType: "standard" });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      const msg = err.response?.data?.message || "Failed to book parcel.";
      const details = err.response?.data?.errors;
      setError(details ? `${msg} ${details.join(" ")}` : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p>Fill in the details below to book your courier.</p>
      </div>

      <div className="form-card">
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="form">
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="originHubId">Origin Hub</label>
              <select id="originHubId" name="originHubId" value={form.originHubId} onChange={handleChange} required>
                <option value="">Select origin hub</option>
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
                placeholder="Enter destination city"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="weightKg">Weight (kg)</label>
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
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Type</label>
              <select id="serviceType" name="serviceType" value={form.serviceType} onChange={handleChange}>
                <option value="standard">Standard</option>
                <option value="express">Express</option>
              </select>
            </div>
          </div>

          <div className="estimate-box">
            <span className="estimate-label">Estimated charge:</span>
            <span className="estimate-value">₹{estimate}</span>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Booking..." : "Book Parcel"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BookParcelPage;
