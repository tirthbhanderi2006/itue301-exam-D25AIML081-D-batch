import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const LIFECYCLE_STEPS = [
  {
    key: "booked",
    label: "01. Booked",
    title: "Confirmed at Origin Hub",
    detail: "Server generates a unique SP tracking ID, locks verified pricing, and queues an async customer SMS notification without blocking checkout.",
  },
  {
    key: "in-transit",
    label: "02. In Transit",
    title: "Dispatched Between Hubs",
    detail: "Assigned delivery agent picks up the parcel from the operational origin hub and updates status forward along the line-haul route.",
  },
  {
    key: "out-for-delivery",
    label: "03. Out for Delivery",
    title: "Last-Mile Courier Run",
    detail: "Parcel arrives at the destination city depot and is out for doorstep handoff by the assigned delivery agent.",
  },
  {
    key: "delivered",
    label: "04. Delivered",
    title: "Completed & Archived",
    detail: "Final delivery state locked. Forward-only state machine prevents accidental rollbacks or skipped stages.",
  },
];

const LandingPage = () => {
  const { token, role } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [activeStage, setActiveStage] = useState(0);

  const [calc, setCalc] = useState({
    originHubId: "",
    destinationCity: "Surat",
    weightKg: "2.5",
    serviceType: "express",
  });

  useEffect(() => {
    let active = true;
    const loadHubs = async () => {
      try {
        const res = await api.get("/hubs");
        if (!active) return;
        const list = res.data?.data || [];
        setHubs(list);
        const firstOperational = list.find((h) => h.isOperational);
        if (firstOperational) {
          setCalc((prev) => ({ ...prev, originHubId: prev.originHubId || firstOperational._id }));
        }
      } catch {
        // Keep calculator usable even if backend is offline
      } finally {
        if (active) setHubsLoading(false);
      }
    };
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  const weight = Number(calc.weightKg);
  const clampedWeight = Number.isFinite(weight) && weight > 0 ? Math.min(30, weight) : 0;
  const basePlusWeight = 50 + 20 * clampedWeight;
  const multiplier = calc.serviceType === "express" ? 1.5 : 1;
  const estimate = clampedWeight > 0 ? Math.round(basePlusWeight * multiplier) : 0;

  const operationalCount = hubs.filter((h) => h.isOperational).length;
  const primaryDestination = role === "agent" || role === "admin" ? "/agent" : "/my-parcels";

  const handleBookFromCalculator = () => {
    if (!token) {
      navigate("/login", { state: { redirectTo: "/book", prefill: calc } });
      return;
    }
    if (role === "agent") {
      navigate("/agent");
      return;
    }
    navigate("/book", { state: { prefill: calc } });
  };

  return (
    <div className="landing">
      <section className="hero-band">
        <div className="page-container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="status-dot dot-live" />
              <span>
                {hubsLoading
                  ? "Checking regional hub network..."
                  : `${operationalCount} of ${hubs.length} regional hubs operational`}
              </span>
            </div>

            <h1 className="hero-title">
              Regional courier booking with zero guesswork.
            </h1>

            <p className="hero-subtitle">
              Book shipments from verified operational hubs, lock transparent weight-based pricing,
              and track every handoff from dispatch to doorstep.
            </p>

            <div className="hero-actions">
              {token ? (
                <>
                  <Link to={primaryDestination} className="btn btn-accent">
                    {role === "agent" || role === "admin" ? "Open Operations Panel" : "View My Parcels"}
                  </Link>
                  {role !== "agent" && (
                    <Link to="/book" className="btn btn-ghost-dark">
                      Book New Parcel
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-accent">
                    Sign In to Ship
                  </Link>
                  <Link to="/login" state={{ register: true }} className="btn btn-ghost-dark">
                    Create Customer Account
                  </Link>
                </>
              )}
            </div>

            <div className="hub-ticker">
              <span className="ticker-label">Live Hubs</span>
              <div className="ticker-pills">
                {hubsLoading ? (
                  <span className="ticker-pill">Loading hubs...</span>
                ) : hubs.length === 0 ? (
                  <span className="ticker-pill">Start backend to view live hub status</span>
                ) : (
                  hubs.map((hub) => (
                    <span key={hub._id} className="ticker-pill">
                      <span className={`status-dot ${hub.isOperational ? "dot-live" : "dot-off"}`} />
                      <span>{hub.city}</span>
                      <span className="ticker-pin">{hub.pincode}</span>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="calc-card">
            <div className="calc-header">
              <div>
                <span className="calc-kicker">Instant Rate Estimator</span>
                <h2>Check shipping cost</h2>
              </div>
              <span className="rate-tag">₹50 base + ₹20/kg</span>
            </div>

            <div className="form">
              <div className="form-group">
                <label htmlFor="calc-hub">Origin Hub</label>
                <select
                  id="calc-hub"
                  value={calc.originHubId}
                  onChange={(e) => setCalc({ ...calc, originHubId: e.target.value })}
                >
                  <option value="">Select operational hub</option>
                  {hubs.map((hub) => (
                    <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                      {hub.name} ({hub.city}) {hub.isOperational ? "" : "— Closed"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="calc-city">Destination City</label>
                <input
                  id="calc-city"
                  type="text"
                  value={calc.destinationCity}
                  onChange={(e) => setCalc({ ...calc, destinationCity: e.target.value })}
                  placeholder="e.g. Surat, Mumbai, Rajkot"
                />
              </div>

              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="calc-weight">Weight (kg)</label>
                  <span className="mono-badge">{clampedWeight || 0} kg / 30 kg max</span>
                </div>
                <div className="weight-combo">
                  <input
                    id="calc-weight-range"
                    type="range"
                    min="0.5"
                    max="30"
                    step="0.5"
                    value={clampedWeight || 0.5}
                    onChange={(e) => setCalc({ ...calc, weightKg: e.target.value })}
                    className="weight-slider"
                    aria-label="Weight slider"
                  />
                  <input
                    id="calc-weight"
                    type="number"
                    min="0.1"
                    max="30"
                    step="0.1"
                    value={calc.weightKg}
                    onChange={(e) => setCalc({ ...calc, weightKg: e.target.value })}
                    className="weight-num"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Service Tier</label>
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-btn ${calc.serviceType === "standard" ? "seg-active" : ""}`}
                    onClick={() => setCalc({ ...calc, serviceType: "standard" })}
                  >
                    <span>Standard</span>
                    <small>1.0× base rate</small>
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${calc.serviceType === "express" ? "seg-active" : ""}`}
                    onClick={() => setCalc({ ...calc, serviceType: "express" })}
                  >
                    <span>Express</span>
                    <small>1.5× priority</small>
                  </button>
                </div>
              </div>

              <div className="calc-summary">
                <div className="calc-breakdown">
                  <span>Base ₹50 + ({clampedWeight || 0} kg × ₹20)</span>
                  <span>{calc.serviceType === "express" ? "× 1.5 Express" : "× 1.0 Standard"}</span>
                </div>
                <div className="calc-total">
                  <span>Estimated Total</span>
                  <strong>₹{estimate}</strong>
                </div>
              </div>

              <button type="button" className="btn btn-primary btn-block" onClick={handleBookFromCalculator}>
                {role === "agent" ? "Open Agent Panel" : "Book with These Details"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="page-container lifecycle-section">
        <div className="section-head-inline">
          <div>
            <span className="calc-kicker">Tracking Pipeline</span>
            <h2>Inspect every delivery stage</h2>
          </div>
          <p className="muted">Click any stage below to see how parcels move through the network.</p>
        </div>

        <div className="lifecycle-tabs" role="tablist" aria-label="Delivery lifecycle stages">
          {LIFECYCLE_STEPS.map((step, index) => (
            <button
              key={step.key}
              type="button"
              role="tab"
              aria-selected={activeStage === index}
              className={`stage-tab ${activeStage === index ? "stage-tab-active" : ""}`}
              onClick={() => setActiveStage(index)}
            >
              {step.label}
            </button>
          ))}
        </div>

        <div className="stage-detail-card">
          <div className="stage-detail-meta">
            <span className="mono-badge">{LIFECYCLE_STEPS[activeStage].key}</span>
            <h3>{LIFECYCLE_STEPS[activeStage].title}</h3>
          </div>
          <p>{LIFECYCLE_STEPS[activeStage].detail}</p>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
