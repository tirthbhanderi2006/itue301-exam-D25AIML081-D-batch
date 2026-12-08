import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [customer, setCustomer] = useState(() => {
    const saved = localStorage.getItem("customer");
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [role, setRole] = useState(() => localStorage.getItem("role") || "");

  const login = (authData) => {
    const { token: newToken, customer: newCustomer } = authData;
    setToken(newToken);
    setCustomer(newCustomer);
    setRole(newCustomer.role);
    localStorage.setItem("token", newToken);
    localStorage.setItem("customer", JSON.stringify(newCustomer));
    localStorage.setItem("role", newCustomer.role);
  };

  const logout = () => {
    setToken("");
    setCustomer(null);
    setRole("");
    localStorage.removeItem("token");
    localStorage.removeItem("customer");
    localStorage.removeItem("role");
  };

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
