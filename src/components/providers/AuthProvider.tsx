"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiFetch } from "@/lib/api";
import {
  setStoredJwtToken,
  signOut as betterAuthSignOut,
  useSession,
} from "@/lib/auth-client";
import type { UserProfile } from "@/types/marketplace";

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: sessionData, isPending: sessionPending } = useSession();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      setProfileLoading(true);
      const res = await apiFetch<UserProfile>("/api/users/me", { auth: true });
      setUser(res.data);
    } catch {
      setUser(null);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionPending) return;

    if (sessionData?.user) {
      void refreshUser();
    } else {
      setStoredJwtToken(null);
      setUser(null);
      setProfileLoading(false);
    }
  }, [sessionPending, sessionData?.user?.id, refreshUser]);

  const logout = useCallback(async () => {
    try {
      await betterAuthSignOut();
    } finally {
      setStoredJwtToken(null);
      setUser(null);
    }
  }, []);

  const isLoading = sessionPending || profileLoading;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        refreshUser,
        logout,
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
