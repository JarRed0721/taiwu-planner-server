const TIMEOUT_MS = 60000;
const META_TTL_MS = 6 * 60 * 60 * 1000;

const ALLOWED_FILTERS = ["kind", "sect", "type", "category", "grade", "slot", "page", "limit"];

export class DataApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

const baseUrl = () => (process.env.TAIWU_DATA_API_URL || "").replace(/\/+$/, "");

const attempt = async (path) => {
  const url = baseUrl();
  const key = process.env.TAIWU_DATA_API_KEY;
  if (!url || !key) {
    throw new DataApiError(500, "The game data API is not configured on the server.");
  }

  let response;
  try {
    response = await fetch(`${url}${path}`, {
      headers: { "X-API-Key": key },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    const error = new DataApiError(504, "The game data service did not respond. It may be waking up, so try again in a minute.");
    error.retryable = true;
    error.cause = cause;
    throw error;
  }

  const body = await response.json().catch(() => ({}));
  if (response.ok) return body;

  const message = body?.error || `Game data service error (${response.status})`;
  if (response.status === 404) throw new DataApiError(404, message);
  if (response.status === 400) throw new DataApiError(400, message);
  if (response.status === 429) throw new DataApiError(429, "The game data service is busy. Try again in a moment.");
  const error = new DataApiError(502, response.status === 401 ? "The server's game data API key was rejected." : message);
  error.retryable = response.status >= 500;
  throw error;
};

const request = async (path) => {
  try {
    return await attempt(path);
  } catch (error) {
    if (!error.retryable) throw error;
    return attempt(path);
  }
};

export const searchItems = (criteria, filters = {}) => {
  const params = new URLSearchParams();
  params.set("public", "true");
  if (criteria) params.set("q", criteria);
  for (const name of ALLOWED_FILTERS) {
    const value = filters[name];
    if (typeof value === "string" && value !== "") params.set(name, value);
  }
  return request(`/api/items?${params.toString()}`);
};

export const getItem = (id) => request(`/api/items/${encodeURIComponent(id)}`);

let metaCache = null;

export const getMeta = async () => {
  if (metaCache && Date.now() - metaCache.fetchedAt < META_TTL_MS) {
    return metaCache.data;
  }
  const data = await request("/api/meta");
  metaCache = { data, fetchedAt: Date.now() };
  return data;
};
