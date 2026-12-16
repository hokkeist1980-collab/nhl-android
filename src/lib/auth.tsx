import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ApiError, apiJson, getTokens, setTokens, type Tokens } from "./api";

export type User = { id: string; email: string; role: string; displayName?: string | null };

type AuthCtx = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const t = await getTokens();
    if (!t) {
      setUser(null);
      return;
    }
    try {
      const me = await apiJson<User>("/me");
      setUser(me);
    } catch (e) {
      // Only an explicitly rejected session clears tokens. Network blips,
      // timeouts and 5xx responses keep the stored session for the next try.
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        await setTokens(null);
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      await refreshMe();
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [refreshMe]);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await apiJson<{ user: User; tokens: Tokens }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    await setTokens(data.tokens);
    setUser(data.user);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const data = await apiJson<{ user: User; tokens: Tokens }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    await setTokens(data.tokens);
    setUser(data.user);
  }, []);

  const signOut = useCallback(async () => {
    const t = await getTokens();
    if (t?.refreshToken) {
      try {
        // Never go through the refresh flow here: refreshing during logout
        // would issue a fresh token pair that would then be orphaned server-side.
        await apiJson(
          "/auth/logout",
          { method: "POST", body: JSON.stringify({ refreshToken: t.refreshToken }) },
          { skipRefresh: true },
        );
      } catch {}
    }
    await setTokens(null);
    setUser(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    // Deletes the server-side account (cascades refresh tokens, favorites and
    // preferences), then drops the local session.
    await apiJson("/me", { method: "DELETE" });
    await setTokens(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut, deleteAccount, refreshMe }),
    [user, loading, signIn, signUp, signOut, deleteAccount, refreshMe],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}
