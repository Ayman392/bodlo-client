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
import { apiFetch, authApi, notificationsApi } from "@/lib/api";
import { invalidateDashboardCache } from "@/lib/dashboardCache";
import {
  setStoredJwtToken,
  signIn as betterAuthSignIn,
  signOut as betterAuthSignOut,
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
  hasSessionUserRef.current = Boolean(sessionData?.user);

  const refreshNotificationsCount = useCallback(async () => {
    try {
      const res = await notificationsApi.list({ limit: 1 });
      const count = res.unreadCount ?? res.meta?.unreadCount ?? 0;
      setUnreadNotifications(count);
    } catch {
      // Ignore transient notification count failures
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    try {
      // 1. Try custom JWT/cookie session on bodlo-server first
      try {
        const meRes = await authApi.getMe();
        if (meRes.data?.user) {
          setUser(meRes.data.user);
          setUnreadNotifications(meRes.data.unreadNotificationCount ?? 0);
          return meRes.data.user;
        }
      } catch {
        // Fall through to BetterAuth-backed /api/users/me
      }

      // 2. Fallback to BetterAuth session if active
      if (hasSessionUserRef.current) {
        const res = await apiFetch<UserProfile>("/api/users/me", {
          auth: true,
        });
        setUser(res.data);
        void refreshNotificationsCount();
        return res.data;
      }

      setUser(null);
      setUnreadNotifications(0);
      return null;
    } catch {
      setUser(null);
      setUnreadNotifications(0);
      return null;
    } finally {
      setInitialLoading(false);
    }
  }, [refreshNotificationsCount]);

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
      const res = await authApi.login({ email, password });
      if (res.data?.token) {
        setStoredJwtToken(res.data.token);
      }
      setUser(res.data.user);
      setInitialLoading(false);
      void refreshNotificationsCount();
      return res.data.user;
    },
    [refreshNotificationsCount]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<UserProfile> => {
      const res = await authApi.register(payload);
      if (res.data?.token) {
        setStoredJwtToken(res.data.token);
      }
      setUser(res.data.user);
      setInitialLoading(false);
      setUnreadNotifications(0);
      return res.data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout().catch(() => undefined);
      await betterAuthSignOut().catch(() => undefined);
    } finally {
      invalidateDashboardCache();
      setStoredJwtToken(null);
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

  const isLoading = initialLoading;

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
