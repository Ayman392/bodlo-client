import {
  API_BASE_URL,
  fetchBetterAuthJwt,
  setStoredJwtToken,
} from "./auth-client";
import type { ApiResponse } from "@/types/marketplace";

export class ApiError extends Error {
  status: number;
  errors?: Array<{ path: string; message: string }>;
  data?: unknown;

  constructor(
    status: number,
    message: string,
    errors?: Array<{ path: string; message: string }>,
    data?: unknown
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiResponse<T>> {
  const { body, auth = false, query, headers: customHeaders, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const jwt = await fetchBetterAuthJwt();
    if (jwt) {
      headers.set("Authorization", `Bearer ${jwt}`);
    }
  }

  const url = buildUrl(path, query);

  const executeRequest = async (reqHeaders: Headers) =>
    fetch(url, {
      ...rest,
      headers: reqHeaders,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let response = await executeRequest(headers);

  // If JWT expired, refresh once from BetterAuth session cookie and retry
  if (response.status === 401 && auth) {
    const refreshedJwt = await fetchBetterAuthJwt(true);
    if (refreshedJwt) {
      headers.set("Authorization", `Bearer ${refreshedJwt}`);
      response = await executeRequest(headers);
    } else {
      setStoredJwtToken(null);
    }
  }

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorMessage =
      payload?.message || `Request failed with status ${response.status}`;
    throw new ApiError(
      response.status,
      errorMessage,
      payload?.errors,
      payload?.data
    );
  }

  if (!payload) {
    return {
      success: true,
      message: "OK",
      data: undefined as T,
    };
  }

  return payload;
}
