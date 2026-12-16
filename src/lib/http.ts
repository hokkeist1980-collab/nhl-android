export type FetchJsonOptions = {
  timeoutMs?: number;
  signal?: AbortSignal;
};

export async function fetchJson<T>(
  url: string,
  init: RequestInit = {},
  options: FetchJsonOptions = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 15000;
  const controller = new AbortController();
  const external = options.signal ?? init.signal;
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
    const res = await fetch(url, { ...init, signal: controller.signal });
    // Response.text() decodes UTF-8 and avoids relying on TextDecoder, which
    // is not guaranteed to be available across all JS engines.
    const text = (await res.text()).replace(/^\uFEFF/, "");

    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} for ${url}`);
        }
        throw new Error(`Invalid JSON response from ${url}`);
      }
    }

    if (!res.ok) {
      const message =
        data && typeof data === "object" && "message" in data && typeof (data as any).message === "string"
          ? (data as any).message
          : `HTTP ${res.status} for ${url}`;
      throw new Error(message);
    }

    return data as T;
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
