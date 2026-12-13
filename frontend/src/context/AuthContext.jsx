import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "../api";
import { clearSession, getSession, setSession, subscribeSession } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setLocalSession] = useState(getSession());

  // Stay in sync with the API client (e.g. it clears the session on an expired token).
  useEffect(() => subscribeSession(setLocalSession), []);

  // Refresh the user's profile/role from the server once on load.
  useEffect(() => {
    if (!getSession()?.access) return;
    authApi
      .me()
      .then((user) => {
        const current = getSession();
        if (current) setSession({ ...current, user });
      })
      .catch(() => {
        /* a 401 is handled (and the session cleared) by the API client */
      });
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await authApi.login({ username, password });
    setSession({ user: data.user, access: data.access, refresh: data.refresh });
    return data.user;
  }, []);

  const register = useCallback(async (fields) => {
    const data = await authApi.register(fields);
    setSession({ user: data.user, access: data.access, refresh: data.refresh });
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAdmin: session?.user?.role === "admin",
      login,
      register,
      logout: clearSession,
    }),
    [session, login, register]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
