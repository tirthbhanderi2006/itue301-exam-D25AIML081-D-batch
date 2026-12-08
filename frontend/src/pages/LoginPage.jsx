import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const LoginPage = () => {
  const { login, token } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      navigate(role === "agent" ? "/agent" : "/my-parcels", { replace: true });
    }
  }, [token, role, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await api.post("/auth/register", {
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
        });
        const res = await api.post("/auth/login", { email: form.email, password: form.password });
        login(res.data.data);
        navigate("/my-parcels");
      } else {
        const res = await api.post("/auth/login", { email: form.email, password: form.password });
        login(res.data.data);
        const loggedInRole = res.data?.data?.customer?.role;
        navigate(loggedInRole === "agent" ? "/agent" : "/my-parcels");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1>SwiftParcel</h1>
          <p>Courier Booking & Tracking</p>
        </div>
        <h2>{isRegister ? "Create Account" : "Login"}</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit} className="form">
          {isRegister && (
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input id="name" name="name" type="text" value={form.name} onChange={handleChange} placeholder="Enter your name" required={isRegister} />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="Enter your email" required />
          </div>
          {isRegister && (
            <div className="form-group">
              <label htmlFor="phone">Phone</label>
              <input id="phone" name="phone" type="text" value={form.phone} onChange={handleChange} placeholder="Enter phone number" />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" value={form.password} onChange={handleChange} placeholder="Enter password" required />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Please wait..." : isRegister ? "Register & Login" : "Login"}
          </button>
        </form>
        <p className="auth-toggle">
          {isRegister ? "Already have an account?" : "New customer?"}{" "}
          <button type="button" className="link-btn" onClick={() => { setIsRegister(!isRegister); setError(""); }}>
            {isRegister ? "Login here" : "Register here"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
