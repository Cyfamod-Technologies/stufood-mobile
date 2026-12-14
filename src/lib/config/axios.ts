import axios, { AxiosError, type AxiosInstance } from "axios";
import axiosRetry, { exponentialDelay, isNetworkError } from "axios-retry";
import { getToken, deleteToken } from "~/lib/secure-storage";
import { router } from "expo-router";
import { logger } from "~/lib/utils/logger";
import {
  createLogId,
  debugStore,
  isDebugOverlayEnabled,
  LogEntry,
} from "~/lib/debug-store";

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const SYSTEM_KEY = process.env.EXPO_PUBLIC_SYSTEM_KEY;

function createAxiosInstance() {
  // `axios.create` is the documented API; the named `create` export is not.
  // eslint-disable-next-line import/no-named-as-default-member
  return axios.create({
    baseURL: BASE_URL,
    timeout: 45000,
    headers: {
      common: {
        Accept: "application/json",
        // The backend rejects every request without this key (HTTP 200
        // "Request not found!"), so both instances send it.
        ...(SYSTEM_KEY ? { "System-Key": SYSTEM_KEY } : {}),
      },
      post: { "Content-Type": "application/json" },
    },
  });
}

export const axiosInstance = createAxiosInstance();
export const axiosPrivate = createAxiosInstance();

// The Stuqet API reports many business-rule failures as HTTP 200 with
// `{ result: false, message }` (wrong password, package limit, "not yours"…).
// Turn those into rejected requests so every caller's onError path runs.
function rejectWhenResultFalse(instance: AxiosInstance) {
  instance.interceptors.response.use((response) => {
    const data = response.data as
      | {
          result?: boolean;
          success?: boolean;
          status?: unknown;
          message?: unknown;
        }
      | undefined;
    // Unknown /api paths hit the backend's Route::fallback, which answers
    // HTTP 200 `{ success: false, status: 404, message: "Invalid Route" }`.
    // Report it as the 404 it is (routes the app calls but the backend lacks,
    // see docs/customer-api-integration.md).
    if (
      data &&
      typeof data === "object" &&
      data.success === false &&
      data.status === 404
    ) {
      response.status = 404;
      throw new AxiosError(
        typeof data.message === "string" ? data.message : "Invalid Route",
        AxiosError.ERR_BAD_REQUEST,
        response.config,
        response.request,
        response,
      );
    }
    if (data && typeof data === "object" && data.result === false) {
      const message = Array.isArray(data.message)
        ? data.message.join(" ")
        : typeof data.message === "string"
          ? data.message
          : "Request failed";
      response.status = 400;
      throw new AxiosError(
        message,
        AxiosError.ERR_BAD_REQUEST,
        response.config,
        response.request,
        response,
      );
    }
    return response;
  });
}

rejectWhenResultFalse(axiosInstance);
rejectWhenResultFalse(axiosPrivate);

// Demo mode: answer every request from the bundled sample data, the vendor
// data in the vendor app and the customer + rider data in the customer app.
// The literal env check lets Metro drop src/demo from release builds.
if (process.env.EXPO_PUBLIC_DEMO_MODE === "true") {
  if (process.env.EXPO_PUBLIC_ROUTE === "vendor") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { installDemoAdapter } = require("~/demo") as typeof import("~/demo");
    installDemoAdapter([axiosInstance, axiosPrivate]);
  } else {
    const { installCustomerDemoAdapter } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("~/demo/customer") as typeof import("~/demo/customer");
    installCustomerDemoAdapter([axiosInstance, axiosPrivate]);
  }
}

async function logout() {
  await deleteToken();
  router.replace("/(auth)/login");
}

axiosPrivate.interceptors.request.use(
  async (request) => {
    const token = await getToken();
    if (token) {
      request.headers.Authorization = `Bearer ${token}`;
    }
    return request;
  },
  (error) => Promise.reject(error),
);

axiosPrivate.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;

    if (!originalRequest) return Promise.reject(error);

    const status = error?.response?.status;
    const message =
      error?.response?.data?.error ||
      error?.response?.data?.message ||
      error?.response?.data?.detail ||
      error?.message ||
      "Network Error";

    logger.apiError(
      error,
      `${error?.config?.method?.toUpperCase()} ${error?.config?.url}`,
    );

    if (status === 401) {
      if (
        message === "Token is invalid or expired" ||
        message === "Token is blacklisted"
      ) {
        await logout();
      }
    }

    return Promise.reject(error);
  },
);

// Customer + rider app: any 401 means the Sanctum token is gone (revoked,
// expired, or "Expire my session" in demo mode), so go back to the login screen.
// The vendor app has its own "Session expired" screen (features/auth/session-expiry.ts).
if (process.env.EXPO_PUBLIC_ROUTE !== "vendor") {
  let leaving = false;
  axiosPrivate.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error?.response?.status === 401 && !leaving) {
        leaving = true;
        await logout();
        setTimeout(() => {
          leaving = false;
        }, 2000);
      }
      return Promise.reject(error);
    },
  );
}

axiosRetry(axiosPrivate, {
  retries: 2,
  retryDelay: exponentialDelay,
  shouldResetTimeout: true,
  retryCondition: (error) => {
    const status = error.response?.status ?? 0;
    if (status === 401 || (status >= 400 && status < 500)) return false;
    return isNetworkError(error) || (status >= 500 && status <= 599);
  },
});

axiosRetry(axiosInstance, {
  retries: 2,
  retryDelay: exponentialDelay,
  shouldResetTimeout: true,
  retryCondition: (error) => {
    const status = error.response?.status ?? 0;
    return isNetworkError(error) || (status >= 500 && status <= 599);
  },
});

// ---------------------------------------------------------------------------
// Debug logger interceptor (dev + preview builds only)
//
// Feeds the in-app DebugOverlay. Registered last so the response handler runs
// after retry/logout interceptors and captures the final outcome the caller
// receives. The request handler runs first (axios runs request interceptors in
// reverse registration order), so it stamps the start time before any other
// mutation.
// ---------------------------------------------------------------------------

const safeParseRequestBody = (data: unknown) => {
  if (data == null) return undefined;
  if (typeof data !== "string") return data;
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
};

// Header names redacted from debug logs so bearer tokens / cookies are never
// surfaced in the in-app DebugOverlay (which is enabled on preview builds too).
const REDACTED_HEADERS = new Set(["authorization", "cookie", "set-cookie"]);

const headersToRecord = (
  headers: unknown,
): Record<string, string> | undefined => {
  if (!headers || typeof headers !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(
    headers as Record<string, unknown>,
  )) {
    if (value == null) continue;
    out[key] = REDACTED_HEADERS.has(key.toLowerCase())
      ? "[redacted]"
      : typeof value === "string"
        ? value
        : String(value);
  }
  return out;
};

const attachDebugLogger = (
  instance: ReturnType<typeof createAxiosInstance>,
  source: NonNullable<LogEntry["source"]>,
) => {
  if (!isDebugOverlayEnabled) return;

  instance.interceptors.request.use((config) => {
    (config as any)._debugStartTime = Date.now();
    return config;
  });

  instance.interceptors.response.use(
    (response) => {
      const startTime = (response.config as any)?._debugStartTime as
        number | undefined;
      const duration =
        typeof startTime === "number" ? Date.now() - startTime : undefined;

      debugStore.add({
        id: createLogId(),
        timestamp: new Date(),
        method: (response.config.method ?? "GET").toUpperCase(),
        url: response.config.url ?? "",
        baseURL: response.config.baseURL,
        status: response.status,
        requestBody: safeParseRequestBody(response.config.data),
        requestHeaders: headersToRecord(response.config.headers),
        responseBody: response.data,
        responseHeaders: headersToRecord(response.headers),
        duration,
        source,
      });

      return response;
    },
    (error) => {
      const startTime = (error?.config as any)?._debugStartTime as
        number | undefined;
      const duration =
        typeof startTime === "number" ? Date.now() - startTime : undefined;

      debugStore.add({
        id: createLogId(),
        timestamp: new Date(),
        method: (error?.config?.method ?? "GET").toUpperCase(),
        url: error?.config?.url ?? "",
        baseURL: error?.config?.baseURL,
        status: error?.response?.status,
        requestBody: safeParseRequestBody(error?.config?.data),
        requestHeaders: headersToRecord(error?.config?.headers),
        responseBody: error?.response?.data,
        responseHeaders: headersToRecord(error?.response?.headers),
        duration,
        error: error?.message,
        source,
      });

      return Promise.reject(error);
    },
  );
};

attachDebugLogger(axiosInstance, "public");
attachDebugLogger(axiosPrivate, "private");

export default axiosInstance;
