const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "https://api.prooflynk.app"
)
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");

let accessToken = null;
let refreshPromise = null;
let onSessionExpired = () => {};
let onPlanLimitReached = () => {};

function getUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const versionedPath = normalizedPath.startsWith("/api/v1/")
    ? normalizedPath
    : `/api/v1${normalizedPath}`;
  return `${API_BASE_URL}${versionedPath}`;
}

function getWebSocketUrl(path) {
  return getUrl(path).replace(/^http/, "ws");
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function findPlanLimitDetails(value, depth = 0) {
  if (depth > 5 || value == null) return null;

  if (typeof value === "string") {
    try {
      return findPlanLimitDetails(JSON.parse(value), depth + 1);
    } catch {
      return null;
    }
  }

  if (typeof value !== "object") return null;
  if (value.code === "PLAN_LIMIT_REACHED" || value.code === "BUSINESS_LIMIT_REACHED") {
    return {
      code: value.code,
      message:
        typeof value.message === "string"
          ? value.message
          : "You’ve reached the limit for your current plan.",
      limit: typeof value.limit === "number" ? value.limit : null,
      current: typeof value.current === "number" ? value.current : null,
      upgrade_plan:
        typeof value.upgrade_plan === "string" ? value.upgrade_plan : null,
    };
  }

  for (const key of ["detail", "error", "errors", "message", "data"]) {
    const result = findPlanLimitDetails(value[key], depth + 1);
    if (result) return result;
  }
  return null;
}

async function readResponse(response) {
  const responseText = await response.text();
  let responseData = null;

  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = responseText;
    }
  }

  if (!response.ok) {
    const details = responseData?.detail ?? responseData?.errors ?? responseData;
    const planLimitDetails = findPlanLimitDetails(responseData);
    if (planLimitDetails) onPlanLimitReached(planLimitDetails);
    const message =
      planLimitDetails?.message ??
      (details && typeof details === "object" && typeof details.message === "string" ? details.message : null) ??
      responseData?.message ??
      (typeof details === "string"
        ? details
        : Array.isArray(details)
          ? details.map((item) => item?.msg ?? "Check the information you entered.").join(" ")
          : details
            ? "The request could not be completed."
            : response.statusText);
    throw new ApiError(
      message || `Request failed with status ${response.status}.`,
      response.status,
      details,
    );
  }

  return responseData;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

export function setPlanLimitReachedHandler(handler) {
  onPlanLimitReached = handler;
}

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(getUrl("/auth/refresh"), {
        method: "POST",
        headers: { Accept: "application/json" },
        credentials: "include",
      });

      try {
        const data = await readResponse(response);
        if (typeof data?.access_token !== "string" || !data.access_token) {
          throw new ApiError(
            "The refresh response did not include an access token.",
            response.status,
            data,
          );
        }
        setAccessToken(data.access_token);
        return data.access_token;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setAccessToken(null);
          onSessionExpired();
        }
        throw error;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

function shouldRefreshOnUnauthorized(path) {
  return ![
    "/auth/refresh",
    "/auth/login",
    "/auth/register",
    "/auth/forgot-password",
    "/auth/reset-password",
  ].some((publicPath) => path.startsWith(publicPath));
}

async function request(method, path, body, options = {}, hasRetried = false) {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    headers.set("Content-Type", "application/json");
  } else if (isFormData) {
    headers.delete("Content-Type");
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  } else {
    headers.delete("Authorization");
  }

  const response = await fetch(
    getUrl(path),
    {
      ...options,
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    },
  );

  if (
    response.status === 401 &&
    !hasRetried &&
    accessToken &&
    shouldRefreshOnUnauthorized(path)
  ) {
    await refreshAccessToken();
    return request(method, path, body, options, true);
  }

  return readResponse(response);
}

export const api = {
  get: (path, options) => request("GET", path, undefined, options),
  post: (path, body, options) => request("POST", path, body, options),
  put: (path, body, options) => request("PUT", path, body, options),
  patch: (path, body, options) => request("PATCH", path, body, options),
  delete: (path, options) => request("DELETE", path, undefined, options),
  refreshAccessToken,
  getAccessToken: () => accessToken,
  getWebSocketUrl,
  setAccessToken,
  setSessionExpiredHandler,
  setPlanLimitReachedHandler,
};

export default api;
