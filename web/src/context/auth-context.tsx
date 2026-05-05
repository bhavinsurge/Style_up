"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { apiFetch, getStoredToken, setStoredToken } from "@/lib/api";

export type User = {
  id: string;
  userName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
};

type AuthState = {
  token: string | null;
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    userName: string;
    email: string;
    password: string;
    phone: string;
    dateOfBirth?: string;
    gender: string;
  }) => Promise<void>;
  updateProfile: (data: {
    userName?: string;
    phone?: string;
    dateOfBirth?: string;
    gender?: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const t = getStoredToken();
    setToken(t);
    if (!t) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<User>("/auth/me");
      setUser(me);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ accessToken: string; user: User }>(
      "/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
    );
    setStoredToken(res.accessToken);
    setToken(res.accessToken);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (data: {
      userName: string;
      email: string;
      password: string;
      phone: string;
      dateOfBirth?: string;
      gender: string;
    }) => {
      const res = await apiFetch<{ accessToken: string; user: User }>(
        "/auth/register",
        { method: "POST", body: JSON.stringify(data) },
      );
      setStoredToken(res.accessToken);
      setToken(res.accessToken);
      setUser(res.user);
    },
    [],
  );

  const updateProfile = useCallback(
    async (data: {
      userName?: string;
      phone?: string;
      dateOfBirth?: string;
      gender?: string;
    }) => {
      const me = await apiFetch<User>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      setUser(me);
    },
    [],
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login,
      register,
      updateProfile,
      logout,
      refreshUser,
    }),
    [token, user, loading, login, register, updateProfile, logout, refreshUser],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
