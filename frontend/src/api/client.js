/**
 * Minimal fetch wrapper for the Django REST API.
 *
 * - Attaches the JWT access token to every request.
 * - On a 401 it transparently refreshes the access token once and retries.
 * - Normalises failures into ApiError so the UI can show clear messages.
 */
const API_BASE = (import.meta.env?.VITE_API_URL || "").replace(/\/$/, "");
const STORAGE_KEY = "encore.session";

export class ApiError extends Error {
  constructor(status, data, message) {
    super(message || "Request failed");
    this.name = "ApiError";
    this.status = status; // 0 means the server could not be reached
    this.data = data; // parsed JSON body, if any
  }
}

// ---- Session storage --------------------------------------------------------
function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

let session = readStorage(); // { user, access, refresh } | null
const listeners = new Set();

export const getSession = () => session;

export function setSession(next) {
  session = next;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable (private mode); keep the in-memory session */
  }
  listeners.forEach((fn) => fn(session));
}

export const clearSession = () => setSession(null);

export function subscribeSession(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---- Helpers ------------------------------------------------------------------
function buildUrl(path, params) {
  const qs = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") qs.append(key, value);
  });
  const query = qs.toString();
  return `${API_BASE}${path}${query ? `?${query}` : ""}`;
}

async function parseBody(res) {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null; // e.g. an HTML error page
  }
}

let refreshing = null; // single-flight so parallel 401s trigger one refresh

function refreshAccessToken() {
  if (!session?.refresh) return Promise.reject(new ApiError(401, null));
  if (!refreshing) {
    const refreshToken = session.refresh;
    refreshing = fetch(`${API_BASE}/api/auth/token/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
    })
      .then(async (res) => {
        const data = await parseBody(res);
        if (!res.ok || !data?.access) throw new ApiError(res.status, data);
        setSession({ ...session, access: data.access, refresh: data.refresh || refreshToken });
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

const UNREACHABLE = "Cannot reach the server. Check that the backend is running.";

/**
 * @param {string} path e.g. "/api/events"
 * @param {{method?: string, body?: any, params?: object, auth?: boolean}} [options]
 */
export async function request(path, { method = "GET", body, params, auth = true } = {}) {
  const url = buildUrl(path, params);

  const send = async () => {
    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && session?.access) headers.Authorization = `Bearer ${session.access}`;
    try {
      return await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(0, null, UNREACHABLE);
    }
  };

  let res = await send();

  if (res.status === 401 && auth && session?.refresh) {
    try {
      await refreshAccessToken();
    } catch {
      clearSession();
      throw new ApiError(401, { detail: "Your session has expired. Please sign in again." });
    }
    res = await send();
  }

  const data = await parseBody(res);
  if (!res.ok) {
    if (res.status === 401 && auth) clearSession();
    throw new ApiError(res.status, data);
  }
  return data;
}

// ---- Error formatting -----------------------------------------------------------
const toText = (value) => (Array.isArray(value) ? value.join(" ") : String(value));

/** A single human-readable message for any thrown error. */
export function describeError(err) {
  if (!(err instanceof ApiError)) return err?.message || "Something went wrong.";
  const data = err.data;
  if (err.status === 0) return err.message;
  if (!data || typeof data !== "object") {
    return err.status >= 500 ? "The server hit an error. Please try again." : `Request failed (${err.status}).`;
  }
  if (data.detail) return toText(data.detail);
  if (data.non_field_errors) return toText(data.non_field_errors);
  const first = Object.entries(data)[0];
  return first ? toText(first[1]) : `Request failed (${err.status}).`;
}

/** Field-level messages ({ fieldName: "message" }) for form validation errors. */
export function fieldErrors(err) {
  const out = {};
  if (err instanceof ApiError && err.status === 400 && err.data && typeof err.data === "object") {
    Object.entries(err.data).forEach(([key, value]) => {
      if (key !== "detail") out[key] = toText(value);
    });
  }
  return out;
}
