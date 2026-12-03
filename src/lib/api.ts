import * as SecureStore from "expo-secure-store";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";

const TOKENS_KEY = "nhl_tokens";

export type Tokens = { accessToken: string; refreshToken: string };

export async function getTokens(): Promise<Tokens | null> {
  const raw = await SecureStore.getItemAsync(TOKENS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Tokens;
  } catch {
    return null;
  }
}

export async function setTokens(t: Tokens | null) {
  if (!t) await SecureStore.deleteItemAsync(TOKENS_KEY);
  else await SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(t));
}

async function refreshTokens(): Promise<Tokens | null> {
  const t = await getTokens();
  if (!t?.refreshToken) return null;
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: t.refreshToken }),
  });
  if (!res.ok) {
    await setTokens(null);
    return null;
  }
  const data = await res.json();
  const next: Tokens = { accessToken: data.tokens.accessToken, refreshToken: data.tokens.refreshToken };
  await setTokens(next);
  return next;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const t = await getTokens();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", headers.get("Content-Type") || "application/json");
  if (t?.accessToken) headers.set("Authorization", `Bearer ${t.accessToken}`);
  let res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status !== 401) return res;
  const next = await refreshTokens();
  if (!next) return res;
  headers.set("Authorization", `Bearer ${next.accessToken}`);
  res = await fetch(`${API_URL}${path}`, { ...init, headers });
  return res;
}

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await apiFetch(path, init);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
  return data as T;
}
