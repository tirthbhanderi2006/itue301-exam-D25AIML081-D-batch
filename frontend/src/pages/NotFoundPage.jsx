import { Link } from "react-router-dom";

const NotFoundPage = () => {
  return (
    <div className="page-container">
      <div className="empty-state">
        <span className="calc-kicker">404 Error</span>
        <h1>Page Not Found</h1>
        <p className="muted">The page you requested does not exist or was moved.</p>
        <Link to="/" className="btn btn-primary btn-sm">
          Back to Overview
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
