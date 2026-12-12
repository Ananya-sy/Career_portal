"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { api } from "./api";
import { assertConfigured, supabase } from "./supabase";
import type { Me } from "./types";

interface AuthState {
  session: Session | null;
  me: Me | null;
  meError: string;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  session: null,
  me: null,
  meError: "",
  loading: true,
  refresh: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [meError, setMeError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async (s: Session | null) => {
    if (!s) {
      setMe(null);
      setMeError("");
      return;
    }
    try {
      setMe(await api<Me>("/me"));
      setMeError("");
    } catch (e) {
      console.warn("[auth] Could not load profile:", (e as Error).message);
      setMe(null);
      setMeError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadMe(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") void loadMe(s);
    });
    return () => data.subscription.unsubscribe();
  }, [loadMe]);

  const value: AuthState = {
    session,
    me,
    meError,
    loading,
    refresh: () => loadMe(session),
    signOut: async () => {
      await supabase.auth.signOut();
      setMe(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Where to land after any sign-in: only same-site paths.
export const safeNext = (next: string | null | undefined) =>
  next && next.startsWith("/") && !next.startsWith("//") ? next : "/";

export async function signInWithGoogle(next = "/") {
  assertConfigured();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext(next))}` },
  });
  if (error) throw error;
}

export function initials(name: string | null | undefined, email?: string) {
  const src = (name || email || "?").trim();
  const parts = src.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}
