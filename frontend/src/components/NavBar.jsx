import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NavBar = () => {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navClass = ({ isActive }) => (isActive ? "nav-link nav-link-active" : "nav-link");

  return (
    <header className="navbar-wrap">
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">SP</span>
          <span className="brand-name">SwiftParcel</span>
        </Link>

        <div className="navbar-links">
          <NavLink to="/" end className={navClass}>
            Overview
          </NavLink>
          {token && (role === "customer" || role === "admin") && (
            <NavLink to="/book" className={navClass}>
              Book Parcel
            </NavLink>
          )}
          {token && (role === "customer" || role === "admin") && (
            <NavLink to="/my-parcels" className={navClass}>
              My Parcels
            </NavLink>
          )}
          {token && (role === "agent" || role === "admin") && (
            <NavLink to="/agent" className={navClass}>
              {role === "admin" ? "Operations" : "Agent Panel"}
            </NavLink>
          )}
        </div>

        <div className="navbar-user">
          {!token ? (
            <Link to="/login" className="btn btn-accent btn-sm">
              Sign In
            </Link>
          ) : (
            <>
              {customer && (
                <span className="user-pill">
                  <span className="user-name">{customer.name}</span>
                  <span className="role-chip">{role}</span>
                </span>
              )}
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default NavBar;
