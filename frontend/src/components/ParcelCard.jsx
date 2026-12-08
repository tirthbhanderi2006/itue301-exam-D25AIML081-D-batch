import { useState } from "react";

const STATUS_COLORS = {
  booked: { bg: "#e6f0fa", color: "#155799", label: "Booked" },
  "in-transit": { bg: "#fff3e0", color: "#c25900", label: "In Transit" },
  "out-for-delivery": { bg: "#f3e8ff", color: "#6b21a8", label: "Out for Delivery" },
  delivered: { bg: "#e6f4ea", color: "#1e6f3d", label: "Delivered" },
  cancelled: { bg: "#f1f2f4", color: "#525866", label: "Cancelled" },
};

const STEPS = ["booked", "in-transit", "out-for-delivery", "delivered"];

const ParcelCard = ({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) => {
  const [copied, setCopied] = useState(false);
  const badge = STATUS_COLORS[status] || { bg: "#eee", color: "#333", label: status };
  const stepIndex = STEPS.indexOf(status);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackingId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <div className="tracking-group">
          <button
            type="button"
            className="tracking-copy-btn"
            onClick={handleCopy}
            title="Copy tracking ID"
          >
            <span className="tracking-id">{trackingId}</span>
            <span className="copy-hint">{copied ? "Copied" : "Copy"}</span>
          </button>
          {serviceType === "express" && <span className="express-tag">EXPRESS</span>}
        </div>
        <span className="status-pill" style={{ backgroundColor: badge.bg, color: badge.color }}>
          {badge.label}
        </span>
      </div>

      {status !== "cancelled" ? (
        <div className="mini-stepper" aria-label={`Status ${badge.label}`}>
          {STEPS.map((step, idx) => (
            <span
              key={step}
              className={`step-bar ${idx <= stepIndex ? "step-bar-done" : ""}`}
              title={STATUS_COLORS[step].label}
            />
          ))}
        </div>
      ) : (
        <div className="cancelled-note">Shipment cancelled before dispatch</div>
      )}

      <div className="parcel-card-body">
        <div className="parcel-detail">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Weight</span>
          <span className="detail-value tabular">{weightKg} kg</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Service</span>
          <span className="detail-value service-text">{serviceType}</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Charge</span>
          <span className="detail-value charge-value tabular">₹{charge}</span>
        </div>
      </div>

      {status === "booked" && (
        <div className="parcel-card-footer">
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onCancel(trackingId)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};

export default ParcelCard;
