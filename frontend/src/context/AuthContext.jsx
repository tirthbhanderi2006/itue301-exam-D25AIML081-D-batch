import { createContext, useCallback, useContext, useState } from "react";

const AuthContext = createContext(null);

const parseSavedCustomer = () => {
  try {
    const saved = localStorage.getItem("customer");
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem("customer");
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [customer, setCustomer] = useState(parseSavedCustomer);
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [role, setRole] = useState(() => localStorage.getItem("role") || "");

  const login = useCallback((authData) => {
    const newToken = authData?.token || "";
    const newCustomer = authData?.customer || null;
    const newRole = newCustomer?.role || "";
    setToken(newToken);
    setCustomer(newCustomer);
    setRole(newRole);
    localStorage.setItem("token", newToken);
    localStorage.setItem("customer", JSON.stringify(newCustomer));
    localStorage.setItem("role", newRole);
  }, []);

  const logout = useCallback(() => {
    setToken("");
    setCustomer(null);
    setRole("");
    localStorage.removeItem("token");
    localStorage.removeItem("customer");
    localStorage.removeItem("role");
  }, []);

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
