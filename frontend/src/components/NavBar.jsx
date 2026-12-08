import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NavBar = () => {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="brand-icon">SP</span>
        <span className="brand-name">SwiftParcel</span>
      </div>
      <div className="navbar-links">
        {!token && <Link to="/" className="nav-link">Login</Link>}
        {token && (role === "customer" || role === "admin") && <Link to="/book" className="nav-link">Book Parcel</Link>}
        {token && (role === "customer" || role === "admin") && <Link to="/my-parcels" className="nav-link">My Parcels</Link>}
        {token && (role === "agent" || role === "admin") && <Link to="/agent" className="nav-link">Agent Panel</Link>}
      </div>
      <div className="navbar-user">
        {token && customer && <span className="user-name">Hi, {customer.name} ({role})</span>}
        {token && (
          <button className="btn btn-outline btn-sm" onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>
    </nav>
  );
};

export default NavBar;
