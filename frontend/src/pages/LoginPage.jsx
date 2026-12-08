import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const DEMO_ACCOUNTS = [
  { label: "Customer", email: "customer@swiftparcel.com", password: "Password@123" },
  { label: "Agent", email: "agent@swiftparcel.com", password: "Password@123" },
  { label: "Admin", email: "admin@swiftparcel.com", password: "Password@123" },
];

const LoginPage = () => {
  const { login, token, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectState = location.state || {};

  const [isRegister, setIsRegister] = useState(Boolean(redirectState.register));
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (token) {
    return <Navigate to={role === "agent" || role === "admin" ? "/agent" : "/my-parcels"} replace />;
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const fillDemo = (account) => {
    setIsRegister(false);
    setError("");
    setForm({ name: "", email: account.email, password: account.password, phone: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const email = form.email.trim();
      if (isRegister) {
        await api.post("/auth/register", {
          name: form.name.trim(),
          email,
          password: form.password,
          phone: form.phone.trim(),
        });
      }
      const res = await api.post("/auth/login", { email, password: form.password });
      login(res.data.data);
      const loggedInRole = res.data?.data?.customer?.role;

      if (redirectState.redirectTo && (loggedInRole === "customer" || loggedInRole === "admin")) {
        navigate(redirectState.redirectTo, { state: { prefill: redirectState.prefill }, replace: true });
        return;
      }
      navigate(loggedInRole === "agent" || loggedInRole === "admin" ? "/agent" : "/my-parcels", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container auth-page">
      <div className="auth-card">
        <div className="auth-top">
          <span className="calc-kicker">SwiftParcel Account</span>
          <h1>{isRegister ? "Create customer account" : "Sign in to your workspace"}</h1>
          <p className="muted">
            {isRegister
              ? "Register to book parcels and track live delivery handoffs."
              : "Access parcel booking, tracking, or courier hub operations."}
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? "auth-tab-active" : ""}`}
            onClick={() => {
              setIsRegister(false);
              setError("");
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? "auth-tab-active" : ""}`}
            onClick={() => {
              setIsRegister(true);
              setError("");
            }}
          >
            Create Account
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form">
          {isRegister && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Aarav Patel"
                required={isRegister}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
            />
          </div>

          {isRegister && (
            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                name="phone"
                type="text"
                value={form.phone}
                onChange={handleChange}
                placeholder="10-digit mobile number"
              />
            </div>
          )}

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="inline-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 6 characters"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Signing in..." : isRegister ? "Create Account & Sign In" : "Sign In"}
          </button>
        </form>

        {!isRegister && (
          <div className="demo-box">
            <span className="demo-label">Quick fill seeded accounts</span>
            <div className="demo-actions">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.label}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fillDemo(acct)}
                >
                  {acct.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
