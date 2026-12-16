import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";
const REQUEST_TIMEOUT_MS = 15000;

const TOKENS_KEY = "nhl_tokens";

// Auth endpoints must never trigger a token refresh on 401 (e.g. wrong password
// on /auth/login would otherwise consume the refresh token and rotate it).
const NO_REFRESH_PREFIXES = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];

export type Tokens = { accessToken: string; refreshToken: string };

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type WebGlobal = { localStorage?: Storage };

const canUseLocalStorage = () =>
  Platform.OS === "web" &&
  typeof (globalThis as WebGlobal).localStorage !== "undefined";

async function storageGet(key: string): Promise<string | null> {
  if (canUseLocalStorage()) {
    return (globalThis as WebGlobal).localStorage!.getItem(key);
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Fallback for environments where SecureStore is unavailable.
    if (typeof (globalThis as WebGlobal).localStorage !== "undefined") {
      return (globalThis as WebGlobal).localStorage!.getItem(key);
    }
    return null;
  }
}

async function storageSet(key: string, value: string): Promise<void> {
  if (canUseLocalStorage()) {
    (globalThis as WebGlobal).localStorage!.setItem(key, value);
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    if (typeof (globalThis as WebGlobal).localStorage !== "undefined") {
      (globalThis as WebGlobal).localStorage!.setItem(key, value);
      return;
    }
    throw new Error("No secure storage available");
  }
}

async function storageDelete(key: string): Promise<void> {
  if (canUseLocalStorage()) {
    (globalThis as WebGlobal).localStorage!.removeItem(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    if (typeof (globalThis as WebGlobal).localStorage !== "undefined") {
      (globalThis as WebGlobal).localStorage!.removeItem(key);
    }
  }
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const external = init.signal;
  let timedOut = false;
  const onExternalAbort = () => controller.abort();
  if (external) {
    if (external.aborted) controller.abort();
    else external.addEventListener("abort", onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error: any) {
    if (timedOut) {
      throw new Error(`Timeout after ${timeoutMs}ms: ${url}`);
    }
    // Caller-initiated aborts are rethrown as-is so callers can ignore them.
    throw error;
  } finally {
    clearTimeout(timer);
    external?.removeEventListener("abort", onExternalAbort);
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

type RefreshResult = { tokens: Tokens | null; invalid: boolean };

async function performRefresh(): Promise<RefreshResult> {
  const t = await getTokens();
  if (!t?.refreshToken) return { tokens: null, invalid: true };
  try {
    const res = await fetchWithTimeout(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: t.refreshToken }),
    });
    if (!res.ok) {
      // Only a rejected refresh token invalidates the session. Transient
      // server errors (5xx) must keep the stored tokens.
      const invalid = res.status === 400 || res.status === 401 || res.status === 403;
      if (invalid) await setTokens(null);
      return { tokens: null, invalid };
    }
    const data = await res.json().catch(() => null);
    const next: Tokens | null =
      data?.tokens?.accessToken && data?.tokens?.refreshToken
        ? { accessToken: data.tokens.accessToken, refreshToken: data.tokens.refreshToken }
        : null;
    if (!next) {
      await setTokens(null);
      return { tokens: null, invalid: true };
    }
    await setTokens(next);
    return { tokens: next, invalid: false };
  } catch {
    // Network failure/timeout: keep tokens so the user can retry later.
    return { tokens: null, invalid: false };
  }
}

// Single-flight refresh: concurrent 401s share one refresh request. Without
// this, rotating refresh tokens would be consumed twice and the second call
// would fail, logging the user out.
let refreshPromise: Promise<RefreshResult> | null = null;

function refreshTokens(): Promise<RefreshResult> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export type ApiFetchOptions = { skipRefresh?: boolean };

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  opts: ApiFetchOptions = {},
): Promise<Response> {
  const t = await getTokens();
  const send = (accessToken?: string) => {
    const headers = new Headers(init.headers);
    if (init.body != null && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    return fetchWithTimeout(`${API_URL}${path}`, { ...init, headers });
  };

  const res = await send(t?.accessToken);
  const canRefresh =
    res.status === 401 &&
    !opts.skipRefresh &&
    !NO_REFRESH_PREFIXES.some((prefix) => path.startsWith(prefix));
  if (!canRefresh) return res;

  const result = await refreshTokens();
  if (!result.tokens) {
    // The refresh token was rejected: surface the original 401 so the caller
    // can drop the session. On transient failures throw a non-auth error so
    // the caller keeps the stored session and can retry later.
    if (result.invalid) return res;
    throw new Error("Unable to refresh session: network error");
  }
  return send(result.tokens.accessToken);
}

export async function apiJson<T>(
  path: string,
  init: RequestInit = {},
  opts: ApiFetchOptions = {},
): Promise<T> {
  const res = await apiFetch(path, init, opts);
  const text = await res.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status}`);
      throw new ApiError(res.status, "Invalid JSON response");
    }
  }
  if (!res.ok) {
    const raw = data?.message;
    const message = Array.isArray(raw)
      ? raw.join("; ")
      : typeof raw === "string" && raw
        ? raw
        : `HTTP ${res.status}`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}
