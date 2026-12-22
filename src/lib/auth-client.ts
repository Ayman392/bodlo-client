import { createAuthClient } from "better-auth/react";

const rawApiUrl =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:5000";

export const API_BASE_URL = rawApiUrl.replace(/\/api$/, "");

export const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";

export const authClient = createAuthClient({
  baseURL: APP_BASE_URL,
});

const JWT_CACHE_KEY = "bodlo_auth_jwt";

export function getStoredJwtToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(JWT_CACHE_KEY);
  } catch {
    return null;
  }
}

export function setStoredJwtToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.sessionStorage.setItem(JWT_CACHE_KEY, token);
    } else {
      window.sessionStorage.removeItem(JWT_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches a fresh JWT from BetterAuth's `/api/auth/token` endpoint using the active session cookie.
 */
export async function fetchBetterAuthJwt(
  forceRefresh = false
): Promise<string | null> {
  if (!forceRefresh) {
    const cached = getStoredJwtToken();
    if (cached) return cached;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/token`, {
      method: "GET",
      credentials: "include",
    });

    if (!res.ok) {
      setStoredJwtToken(null);
      return null;
    }

    const data = (await res.json()) as { token?: string };
    if (data?.token) {
      setStoredJwtToken(data.token);
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

export const { signIn, signUp, signOut, useSession } = authClient;
