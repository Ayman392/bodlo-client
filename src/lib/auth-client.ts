import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

const rawApiUrl =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:5000";

export const API_BASE_URL = rawApiUrl.replace(/\/api$/, "");

export const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";

export const authClient = createAuthClient({
  baseURL: typeof window !== "undefined" ? window.location.origin : APP_BASE_URL,
  plugins: [jwtClient()],
});

const JWT_CACHE_KEY = "bodlo_auth_jwt";

function isTokenExpired(token: string): boolean {
  try {
    const [, payload] = token.split(".");
    if (!payload) return true;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(base64)) as { exp?: number };
    if (!json.exp) return false;
    // Refresh 30 seconds before actual expiry
    return Date.now() >= json.exp * 1000 - 30_000;
  } catch {
    return true;
  }
}

export function getStoredJwtToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const token = window.sessionStorage.getItem(JWT_CACHE_KEY);
    if (!token || isTokenExpired(token)) {
      window.sessionStorage.removeItem(JWT_CACHE_KEY);
      return null;
    }
    return token;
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
 * Fetches a fresh JWT from the Next.js BetterAuth `/api/auth/token` endpoint
 * using the same-origin BetterAuth session cookie.
 */
export async function fetchBetterAuthJwt(
  forceRefresh = false
): Promise<string | null> {
  if (!forceRefresh) {
    const cached = getStoredJwtToken();
    if (cached) return cached;
  }

  try {
    const origin =
      typeof window !== "undefined" ? window.location.origin : APP_BASE_URL;
    const res = await fetch(`${origin}/api/auth/token`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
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
    setStoredJwtToken(null);
    return null;
  } catch {
    return null;
  }
}

export const { signIn, signUp, signOut, useSession } = authClient;
