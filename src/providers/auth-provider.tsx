import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/endpoints";
import { setOnSessionExpired } from "@/api/client";
import { tokenStorage } from "@/api/token-storage";
import type { UserDTO } from "@/types/api";

interface AuthContextValue {
  user: UserDTO | null;
  isHydrated: boolean;
  isAuthenticated: boolean;
  signIn: (username: string, password: string) => Promise<UserDTO>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserDTO | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const handleForcedLogout = useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setOnSessionExpired(handleForcedLogout);
    return () => setOnSessionExpired(null);
  }, [handleForcedLogout]);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        const { accessToken, refreshToken } = await tokenStorage.getTokens();
        if (!accessToken && !refreshToken) {
          if (mounted) setUser(null);
          return;
        }
        const profile = await api.me();
        if (mounted) setUser(profile);
      } catch {
        // api.me already cleared tokens if refresh failed on 401; if network error, keep tokens or treat offline.
        const stillHasToken = await tokenStorage.getAccessToken();
        if (!stillHasToken && mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) setIsHydrated(true);
      }
    }

    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(
    async (username: string, password: string) => {
      const authRes = await api.login(username, password);
      await tokenStorage.setTokens(authRes.accessToken, authRes.refreshToken);
      setUser(authRes.user);
      queryClient.clear();
      return authRes.user;
    },
    [queryClient]
  );

  const signOut = useCallback(async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    try {
      await api.logout(refreshToken);
    } catch {
      // Always clear local session even if server is unreachable.
    } finally {
      await tokenStorage.clearTokens();
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    const profile = await api.me();
    setUser(profile);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isHydrated,
      isAuthenticated: Boolean(user),
      signIn,
      signOut,
      refreshUser,
    }),
    [user, isHydrated, signIn, signOut, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
