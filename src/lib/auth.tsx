import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiJson, getTokens, setTokens, type Tokens } from "./api";

type User = { id: string; email: string; role: string; displayName?: string | null };

type AuthCtx = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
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
    } catch {
      await setTokens(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refreshMe();
      setLoading(false);
    })();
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
        await apiJson("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: t.refreshToken }) });
      } catch {}
    }
    await setTokens(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut, refreshMe }), [user, loading, signIn, signUp, signOut, refreshMe]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}
