import { createContext, useContext, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

// Read the saved login, ignoring one whose token has already expired
function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem("auth"));
    if (saved && new Date(saved.expiresAtUtc) > new Date()) return saved;
  } catch {
    // broken data: treat as logged out
  }
  localStorage.removeItem("auth");
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadSaved);

  async function login(email, password) {
    const { data } = await api.post("/api/auth/login", { email, password });
    const auth = {
      token: data.token,
      role: data.role,
      email: data.email,
      expiresAtUtc: data.expiresAtUtc,
    };
    localStorage.setItem("auth", JSON.stringify(auth));
    setUser(auth);
    return auth;
  }

  function logout() {
    localStorage.removeItem("auth");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}