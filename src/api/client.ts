import type {
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  AuthTokenResponse,
} from "@/types/api";
import { tokenStorage } from "./token-storage";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: { path: string; message: string }[];

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    details?: { path: string; message: string }[]
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (!raw) {
    throw new ApiError(
      "EXPO_PUBLIC_API_URL is not configured in slot-mobile/.env.",
      0,
      "MISSING_API_URL"
    );
  }
  const normalized = raw.replace(/\/+$/, "");
  const allowCleartextInTest = process.env.EXPO_PUBLIC_ALLOW_CLEARTEXT === "true";
  if (!__DEV__ && !allowCleartextInTest && !normalized.startsWith("https://")) {
    throw new ApiError(
      "Production builds require an HTTPS API URL.",
      0,
      "INSECURE_API_URL"
    );
  }
  return normalized;
}

type SessionExpiredListener = () => void;
let onSessionExpiredListener: SessionExpiredListener | null = null;

export function setOnSessionExpired(listener: SessionExpiredListener | null) {
  onSessionExpiredListener = listener;
}

// Single-flight refresh lock so parallel 401 responses never trigger parallel refresh calls.
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessTokenOnce(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (!refreshToken) {
      await tokenStorage.clearTokens();
      onSessionExpiredListener?.();
      return null;
    }

    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await tokenStorage.clearTokens();
        onSessionExpiredListener?.();
        return null;
      }

      const json = (await response.json()) as ApiSuccessEnvelope<AuthTokenResponse>;
      if (!json?.success || !json.data?.accessToken || !json.data?.refreshToken) {
        await tokenStorage.clearTokens();
        onSessionExpiredListener?.();
        return null;
      }

      await tokenStorage.setTokens(json.data.accessToken, json.data.refreshToken);
      return json.data.accessToken;
    } catch {
      // Network failures should not wipe tokens unless the server rejected the refresh token.
      return null;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  authenticated?: boolean;
  retryOn401?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiSuccessEnvelope<T>> {
  const {
    authenticated = true,
    retryOn401 = true,
    body,
    headers: customHeaders,
    ...rest
  } = options;

  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (authenticated) {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Unable to reach server. Check your connection.",
      0,
      "NETWORK_ERROR"
    );
  }

  if (response.status === 401 && authenticated && retryOn401) {
    const newAccessToken = await refreshAccessTokenOnce();
    if (newAccessToken) {
      return apiRequest<T>(path, {
        ...options,
        retryOn401: false,
      });
    }
  }

  const parsed = (await response.json().catch(() => null)) as
    | ApiSuccessEnvelope<T>
    | ApiErrorEnvelope
    | null;

  if (!response.ok || !parsed || !parsed.success) {
    const errBody = parsed && !parsed.success ? parsed.error : null;
    throw new ApiError(
      errBody?.message || `Request failed (${response.status})`,
      response.status,
      errBody?.code || "HTTP_ERROR",
      errBody?.details
    );
  }

  return parsed;
}
