const rawBase = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").trim();

function normalizeApiRoot(base) {
  const noTrailing = base.replace(/\/+$/, "");
  return noTrailing.endsWith("/api") ? noTrailing : `${noTrailing}/api`;
}

export const API_ROOT = normalizeApiRoot(rawBase);

export class ApiError extends Error {
  constructor(status, error, detail, isNetwork = false) {
    super(detail || error || "Request failed");
    this.status = status;
    this.error = error;
    this.detail = detail;
    this.isNetwork = isNetwork;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function apiRequest(
  path,
  { method = "GET", body = null, timeoutMs = 20000, retries = 2, onWakeStatus = null } = {}
) {
  const url = `${API_ROOT}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = {};
  if (body !== null) {
    headers["Content-Type"] = "application/json";
  }

  let lastError = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.status === 204) {
        if (onWakeStatus) onWakeStatus(false);
        return null;
      }

      let payload = null;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        payload = await response.json();
      } else {
        payload = await response.text();
      }

      if (!response.ok) {
        if ([502, 503, 504].includes(response.status) && attempt < retries) {
          if (onWakeStatus) onWakeStatus(true);
          await sleep(1500 * (attempt + 1));
          continue;
        }
        const errTitle =
          (payload && typeof payload === "object" && payload.error) ||
          `HTTP ${response.status}`;
        const errDetail =
          (payload && typeof payload === "object" && payload.detail) ||
          (typeof payload === "string" && payload) ||
          "An unexpected error occurred.";
        if (onWakeStatus) onWakeStatus(false);
        throw new ApiError(response.status, errTitle, errDetail, false);
      }

      if (onWakeStatus) onWakeStatus(false);
      return payload;
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof ApiError) {
        throw err;
      }
      lastError = err;
      const isTimeout = err.name === "AbortError";
      if (attempt < retries) {
        if (onWakeStatus) onWakeStatus(true);
        await sleep(1500 * (attempt + 1));
        continue;
      }
      if (onWakeStatus) onWakeStatus(false);
      throw new ApiError(
        0,
        isTimeout ? "Request timed out" : "Backend unreachable",
        isTimeout
          ? "The weather server took too long to respond. If hosted on Render's free tier, it may still be waking up."
          : "Could not connect to the weather backend. If hosted on Render's free tier, it may be waking up (~30–60s). Please retry.",
        true
      );
    }
  }

  throw lastError;
}

export function getExportUrl(format, ids = []) {
  const params = new URLSearchParams({ format });
  if (ids && ids.length > 0) {
    params.set("ids", ids.join(","));
  }
  return `${API_ROOT}/export?${params.toString()}`;
}
