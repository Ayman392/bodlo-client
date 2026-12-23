"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { apiFetch, notificationsApi } from "@/lib/api";
import { invalidateDashboardCache } from "@/lib/dashboardCache";
import {
  fetchBetterAuthJwt,
  setStoredJwtToken,
  signIn as betterAuthSignIn,
  signOut as betterAuthSignOut,
  signUp as betterAuthSignUp,
  useSession,
} from "@/lib/auth-client";
import { getPusherClient } from "@/lib/pusher-client";
import type { UserProfile } from "@/types/marketplace";

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  location?: string;
  address?: string;
  profileImage?: string;
  intent?: "buy" | "sell";
}

export interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  unreadNotifications: number;
  refreshUser: () => Promise<UserProfile | null>;
  refreshNotificationsCount: () => Promise<void>;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  logout: () => Promise<void>;
  loginWithGoogle: (callbackURL?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: sessionData, isPending: sessionPending } = useSession();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);

  const sessionUserId = sessionData?.user?.id ?? null;
  const lastHydratedSessionIdRef = useRef<string | null | undefined>(undefined);
  const hasSessionUserRef = useRef(false);
  const sessionPendingRef = useRef(sessionPending);
  hasSessionUserRef.current = Boolean(sessionData?.user);
  sessionPendingRef.current = sessionPending;

  const refreshNotificationsCount = useCallback(async () => {
    try {
      const res = await notificationsApi.list({ limit: 1 });
      const count = res.unreadCount ?? res.meta?.unreadCount ?? 0;
      setUnreadNotifications(count);
    } catch {
      // Ignore transient notification count failures
    }
  }, []);

  const fetchProfileWithJwt = useCallback(
    async (forceRefreshToken = false): Promise<UserProfile> => {
      const token = await fetchBetterAuthJwt(forceRefreshToken);
      if (!token) {
        throw new Error("Could not establish an authenticated session token.");
      }

      const res = await apiFetch<UserProfile>("/api/users/me", {
        auth: true,
      });

      return res.data;
    },
    []
  );

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    try {
      if (!sessionPendingRef.current && !hasSessionUserRef.current) {
        setStoredJwtToken(null);
        setUser(null);
        setUnreadNotifications(0);
        return null;
      }

      const profile = await fetchProfileWithJwt(false);
      setUser(profile);
      void refreshNotificationsCount();
      return profile;
    } catch {
      setStoredJwtToken(null);
      setUser(null);
      setUnreadNotifications(0);
      return null;
    } finally {
      setInitialLoading(false);
    }
  }, [fetchProfileWithJwt, refreshNotificationsCount]);

  useEffect(() => {
    if (sessionPending) return;
    if (lastHydratedSessionIdRef.current === sessionUserId) return;
    lastHydratedSessionIdRef.current = sessionUserId;
    void refreshUser();
  }, [sessionPending, sessionUserId, refreshUser]);

  // Subscribe to real-time user notifications via Pusher
  useEffect(() => {
    const userId = user?._id || user?.id;
    if (!userId) return;

    const pusher = getPusherClient();
    if (!pusher) return;

    const channelName = `user-${userId}`;
    const channel = pusher.subscribe(channelName);

    const handleNotification = (payload?: {
      title?: string;
      description?: string;
      message?: string;
    }) => {
      void refreshNotificationsCount();
      if (payload?.title) {
        toast.info(payload.title, {
          description: payload.description || payload.message,
        });
      }
    };

    channel.bind("notification", handleNotification);

    return () => {
      channel.unbind("notification", handleNotification);
      pusher.unsubscribe(channelName);
    };
  }, [user?._id, user?.id, refreshNotificationsCount]);

  const login = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const result = await betterAuthSignIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result?.error) {
        throw new Error(result.error.message || "Invalid email or password");
      }

      try {
        const profile = await fetchProfileWithJwt(true);
        const profileId = profile._id || profile.id || null;
        lastHydratedSessionIdRef.current = profileId;
        setUser(profile);
        setInitialLoading(false);
        void refreshNotificationsCount();
        return profile;
      } catch (err) {
        await betterAuthSignOut().catch(() => undefined);
        setStoredJwtToken(null);
        setUser(null);
        throw err;
      }
    },
    [fetchProfileWithJwt, refreshNotificationsCount]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<UserProfile> => {
      const signUpPayload = {
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        phone: payload.phone?.trim() || "",
        location: payload.location?.trim() || "",
        address: payload.address?.trim() || "",
        accountType: payload.intent === "sell" ? "sell" : "buy",
        profileImage: payload.profileImage || "",
        ...(payload.profileImage ? { image: payload.profileImage } : {}),
      } as Parameters<typeof betterAuthSignUp.email>[0];

      const result = await betterAuthSignUp.email(signUpPayload);

      if (result?.error) {
        throw new Error(result.error.message || "Registration failed");
      }

      try {
        const profile = await fetchProfileWithJwt(true);
        const profileId = profile._id || profile.id || null;
        lastHydratedSessionIdRef.current = profileId;
        setUser(profile);
        setInitialLoading(false);
        setUnreadNotifications(0);
        return profile;
      } catch (err) {
        await betterAuthSignOut().catch(() => undefined);
        setStoredJwtToken(null);
        setUser(null);
        throw err;
      }
    },
    [fetchProfileWithJwt]
  );

  const logout = useCallback(async () => {
    try {
      await betterAuthSignOut().catch(() => undefined);
    } finally {
      invalidateDashboardCache();
      setStoredJwtToken(null);
      lastHydratedSessionIdRef.current = null;
      setUser(null);
      setUnreadNotifications(0);
    }
  }, []);

  const loginWithGoogle = useCallback(async (callbackURL = "/") => {
    const resolvedCallback =
      typeof window !== "undefined" && callbackURL.startsWith("/")
        ? `${window.location.origin}${callbackURL}`
        : callbackURL;

    const result = await betterAuthSignIn.social({
      provider: "google",
      callbackURL: resolvedCallback,
    });

    if (result?.error) {
      throw new Error(result.error.message || "Google sign-in failed");
    }
  }, []);

  const isLoading = initialLoading || (sessionPending && !user);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        unreadNotifications,
        refreshUser,
        refreshNotificationsCount,
        login,
        register,
        logout,
        loginWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
