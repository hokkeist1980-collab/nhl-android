import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";
const REQUEST_TIMEOUT_MS = 15000;

const TOKENS_KEY = "nhl_tokens";

export type Tokens = { accessToken: string; refreshToken: string };

const canUseLocalStorage = () =>
  Platform.OS === "web" &&
  typeof globalThis !== "undefined" &&
  typeof (globalThis as any).localStorage !== "undefined";

async function storageGet(key: string): Promise<string | null> {
  if (canUseLocalStorage()) {
    return (globalThis as any).localStorage.getItem(key);
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Fallback for environments where SecureStore is unavailable.
    if (typeof (globalThis as any).localStorage !== "undefined") {
      return (globalThis as any).localStorage.getItem(key);
    }
    return null;
  }
}

async function storageSet(key: string, value: string): Promise<void> {
  if (canUseLocalStorage()) {
    (globalThis as any).localStorage.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    if (typeof (globalThis as any).localStorage !== "undefined") {
      (globalThis as any).localStorage.setItem(key, value);
      return;
    }
    throw new Error("No secure storage available");
  }
}

async function storageDelete(key: string): Promise<void> {
  if (canUseLocalStorage()) {
    (globalThis as any).localStorage.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    if (typeof (globalThis as any).localStorage !== "undefined") {
      (globalThis as any).localStorage.removeItem(key);
    }
  }
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error: any) {
    if (error?.name === "AbortError") {
      throw new Error(`Timeout after ${timeoutMs}ms: ${url}`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function getTokens(): Promise<Tokens | null> {
  const raw = await storageGet(TOKENS_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Tokens;
  } catch {
    await storageDelete(TOKENS_KEY);
    return null;
  }
}

export async function setTokens(t: Tokens | null) {
  if (!t) await storageDelete(TOKENS_KEY);
  else await storageSet(TOKENS_KEY, JSON.stringify(t));
}

async function refreshTokens(): Promise<Tokens | null> {
  const t = await getTokens();
  if (!t?.refreshToken) return null;
  const res = await fetchWithTimeout(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: t.refreshToken }),
  });
  if (!res.ok) {
    await setTokens(null);
    return null;
  }
  const data = await res.json().catch(() => null);
  const next: Tokens | null =
    data?.tokens?.accessToken && data?.tokens?.refreshToken
      ? { accessToken: data.tokens.accessToken, refreshToken: data.tokens.refreshToken }
      : null;
  if (!next) {
    await setTokens(null);
    return null;
  }
  await setTokens(next);
  return next;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const t = await getTokens();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", headers.get("Content-Type") || "application/json");
  if (t?.accessToken) headers.set("Authorization", `Bearer ${t.accessToken}`);
  let res = await fetchWithTimeout(`${API_URL}${path}`, { ...init, headers });
  if (res.status !== 401) return res;
  const next = await refreshTokens();
  if (!next) return res;
  headers.set("Authorization", `Bearer ${next.accessToken}`);
  res = await fetchWithTimeout(`${API_URL}${path}`, { ...init, headers });
  return res;
}

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await apiFetch(path, init);
  const text = await res.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      throw new Error("Invalid JSON response");
    }
  }
  if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
  return data as T;
}
