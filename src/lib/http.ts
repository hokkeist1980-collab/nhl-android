export type FetchJsonOptions = {
  timeoutMs?: number;
};

export async function fetchJson<T>(
  url: string,
  init: RequestInit = {},
  options: FetchJsonOptions = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 15000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const buffer = await res.arrayBuffer();
    const text = new TextDecoder("utf-8").decode(buffer).replace(/^\uFEFF/, "");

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
    if (error?.name === "AbortError") {
      throw new Error(`Timeout after ${timeoutMs}ms: ${url}`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
