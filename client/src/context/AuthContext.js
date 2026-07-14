import React, { createContext, useContext, useState, useEffect } from "react";
import { getToken, getUser, setToken, setUser, clearToken, apiFetch } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(getUser());
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (getToken() && !user) {
      apiFetch("/auth/me").then(u => { setUserState(u); setUser(u); }).catch(() => clearToken()).finally(() => setLoading(false));
    } else { setLoading(false); }
  }, []);

  function login(token, userData) { setToken(token); setUser(userData); setUserState(userData); }
  function logout() { clearToken(); setUserState(null); }
  function updateUser(u) { setUser(u); setUserState(u); }

  return <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
