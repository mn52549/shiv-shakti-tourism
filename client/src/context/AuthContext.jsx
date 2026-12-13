import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      setLoading(false);
      return;
    }

    api.get("/auth/admin/me")
      .then((response) => {
        setAdmin(response.data.admin);
      })
      .catch(() => {
        localStorage.removeItem("adminToken");
        setAdmin(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  async function login(email, password) {
    const response = await api.post("/auth/admin/login", {
      email,
      password,
    });

    localStorage.setItem(
      "adminToken",
      response.data.token
    );

    setAdmin(response.data.admin);

    return response.data;
  }

  function logout() {
    localStorage.removeItem("adminToken");
    setAdmin(null);
  }

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}