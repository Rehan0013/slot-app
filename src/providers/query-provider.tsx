import React, { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  onlineManager,
} from "@tanstack/react-query";
import { useBatteryAndMotion } from "./battery-motion-provider";
import { ApiError } from "@/api/client";

onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(state.isConnected !== false && state.isInternetReachable !== false);
  });
});

export function AppQueryProvider({ children }: { children: React.ReactNode }) {
  const { isPowerSaver } = useBatteryAndMotion();

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 10 * 60 * 1000,
            retry: (failureCount, error) => {
              if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
                return false;
              }
              return failureCount < 2;
            },
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
          },
        },
      })
  );

  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    queryClient.setDefaultOptions({
      queries: {
        staleTime: isPowerSaver ? 5 * 60 * 1000 : 60 * 1000,
        gcTime: 10 * 60 * 1000,
        refetchOnWindowFocus: !isPowerSaver,
        refetchOnReconnect: !isPowerSaver,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
            return false;
          }
          return failureCount < (isPowerSaver ? 1 : 2);
        },
      },
    });
  }, [isPowerSaver, queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
