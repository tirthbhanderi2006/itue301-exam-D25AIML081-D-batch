const STATUS_COLORS = {
  booked: { bg: "#e3f2fd", color: "#1565c0", label: "Booked" },
  "in-transit": { bg: "#fff3e0", color: "#ef6c00", label: "In Transit" },
  "out-for-delivery": { bg: "#f3e5f5", color: "#7b1fa2", label: "Out for Delivery" },
  delivered: { bg: "#e8f5e9", color: "#2e7d32", label: "Delivered" },
  cancelled: { bg: "#f5f5f5", color: "#616161", label: "Cancelled" },
};

const ParcelCard = ({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) => {
  const badge = STATUS_COLORS[status] || { bg: "#eee", color: "#333", label: status };

  return (
    <div className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="tracking-id">{trackingId}</span>
          {serviceType === "express" && <span className="express-tag">EXPRESS</span>}
        </div>
        <span className="status-pill" style={{ backgroundColor: badge.bg, color: badge.color }}>
          {badge.label}
        </span>
      </div>
      <div className="parcel-card-body">
        <div className="parcel-detail">
          <span className="detail-label">Destination</span>
          <span className="detail-value">{destinationCity}</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Weight</span>
          <span className="detail-value">{weightKg} kg</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Service</span>
          <span className="detail-value service-text">{serviceType}</span>
        </div>
        <div className="parcel-detail">
          <span className="detail-label">Charge</span>
          <span className="detail-value charge-value">Rs. {charge}</span>
        </div>
      </div>
      {status === "booked" && (
        <div className="parcel-card-footer">
          <button className="btn btn-danger btn-sm" onClick={() => onCancel(trackingId)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};

export default ParcelCard;
