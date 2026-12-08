const AgentPanel = () => {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Agent Panel</h1>
        <p>Manage parcel status updates and hub operations.</p>
      </div>

      <div className="panel-card">
        <h2>Status Updates</h2>
        <p className="muted">
          Agent tools placeholder: use the API (<code>PATCH /api/v1/parcels/:id/status</code>) to move parcels
          forward through booked → in-transit → out-for-delivery → delivered.
        </p>
        <div className="agent-placeholder">
          <div className="placeholder-row">
            <span className="placeholder-label">Next action</span>
            <span>Select a parcel from operations and advance its status.</span>
          </div>
          <div className="placeholder-row">
            <span className="placeholder-label">Hub control</span>
            <span>Toggle hub operational status via <code>PATCH /api/v1/hubs/:id</code>.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentPanel;
