import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { NativeModules, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ReactNativeBiometrics from "react-native-biometrics";
import { Lock, ShieldCheck } from "lucide-react-native";
import { useAuth } from "./auth-provider";
import { useAppTheme } from "./theme-provider";
import { useBatteryAndMotion } from "./battery-motion-provider";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";

const BIOMETRIC_PREF_KEY = "slot_tracker_biometric_lock";
const INACTIVITY_LOCK_MS = 60 * 1000;
const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });

interface SecurityContextValue {
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  isLocked: boolean;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  unlockWithBiometrics: () => Promise<boolean>;
  recordUserActivity: () => void;
}

const SecurityContext = createContext<SecurityContextValue | null>(null);

export function SecurityProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { palette } = useAppTheme();
  const { appState } = useBatteryAndMotion();

  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabledState] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const lastActiveRef = useRef<number>(Date.now());
  const backgroundedAtRef = useRef<number | null>(null);
  const isPromptingRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    async function init() {
      const [sensorResult, savedPref] = await Promise.all([
        rnBiometrics.isSensorAvailable().catch(() => ({ available: false })),
        AsyncStorage.getItem(BIOMETRIC_PREF_KEY).catch(() => null),
      ]);
      if (!mounted) return;
      const available = Boolean(sensorResult.available);
      setBiometricAvailable(available);
      if (savedPref === "true" && available) {
        setBiometricEnabledState(true);
      } else {
        setBiometricEnabledState(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  // Block screenshots on Android via FLAG_SECURE when authenticated
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const screenPrivacy = NativeModules.ScreenPrivacy as
      | { setSecure?: (enabled: boolean) => void }
      | undefined;
    if (!screenPrivacy?.setSecure) return;

    const shouldBlock =
      isAuthenticated && process.env.EXPO_PUBLIC_ALLOW_DEV_SCREENSHOTS !== "1";
    screenPrivacy.setSecure(shouldBlock);
    return () => {
      screenPrivacy.setSecure?.(false);
    };
  }, [isAuthenticated]);

  const setBiometricEnabled = useCallback(
    async (enabled: boolean) => {
      if (enabled && biometricAvailable) {
        const res = await rnBiometrics
          .simplePrompt({ promptMessage: "Confirm biometrics to enable App Lock" })
          .catch(() => ({ success: false }));
        if (!res.success) return;
      }
      setBiometricEnabledState(enabled);
      await AsyncStorage.setItem(BIOMETRIC_PREF_KEY, enabled ? "true" : "false").catch(() => {});
    },
    [biometricAvailable]
  );

  const unlockWithBiometrics = useCallback(async (): Promise<boolean> => {
    if (isPromptingRef.current) return false;
    isPromptingRef.current = true;
    setUnlockError(null);
    try {
      const res = await rnBiometrics.simplePrompt({
        promptMessage: "Unlock Slot Tracker",
        cancelButtonText: "Cancel",
      });
      if (res.success) {
        lastActiveRef.current = Date.now();
        setIsLocked(false);
        haptics.success();
        return true;
      }
      setUnlockError("Authentication cancelled or failed.");
      return false;
    } catch {
      setUnlockError("Unable to authenticate right now.");
      return false;
    } finally {
      isPromptingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !biometricEnabled) {
      setIsLocked(false);
      return;
    }

    if (appState !== "active") {
      if (!backgroundedAtRef.current) {
        backgroundedAtRef.current = Date.now();
      }
    } else if (backgroundedAtRef.current) {
      const awayMs = Date.now() - backgroundedAtRef.current;
      backgroundedAtRef.current = null;
      if (awayMs >= 1500) {
        setIsLocked(true);
      }
    }
  }, [appState, isAuthenticated, biometricEnabled]);

  useEffect(() => {
    if (!isAuthenticated || !biometricEnabled || isLocked || appState !== "active") return;
    const interval = setInterval(() => {
      if (Date.now() - lastActiveRef.current >= INACTIVITY_LOCK_MS) {
        setIsLocked(true);
      }
    }, 10_000);
    return () => clearInterval(interval);
  }, [isAuthenticated, biometricEnabled, isLocked, appState]);

  const recordUserActivity = useCallback(() => {
    lastActiveRef.current = Date.now();
  }, []);

  const showSwitcherPrivacyOverlay = isAuthenticated && appState !== "active";

  const value = useMemo<SecurityContextValue>(
    () => ({
      biometricAvailable,
      biometricEnabled,
      isLocked,
      setBiometricEnabled,
      unlockWithBiometrics,
      recordUserActivity,
    }),
    [
      biometricAvailable,
      biometricEnabled,
      isLocked,
      setBiometricEnabled,
      unlockWithBiometrics,
      recordUserActivity,
    ]
  );

  return (
    <SecurityContext.Provider value={value}>
      <View style={styles.root} onTouchStart={recordUserActivity}>
        {children}

        {isAuthenticated && isLocked && (
          <View style={styles.overlayWrap}>
            <AtmosphericBackground>
              <View style={styles.overlayCenter}>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: palette.glassBgElevated,
                      borderColor: palette.glassBorder,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBadge,
                      {
                        backgroundColor: palette.iconSurfaceBg,
                        borderColor: palette.iconSurfaceBorder,
                      },
                    ]}
                  >
                    <Lock size={28} color={palette.primary} />
                  </View>
                  <Text style={[styles.title, { color: palette.onSurface }]}>
                    Portfolio Locked
                  </Text>
                  <Text style={[styles.subtitle, { color: palette.onSurfaceVariant }]}>
                    Verify your biometrics to access investor records.
                  </Text>
                  {unlockError && (
                    <Text style={[styles.errorText, { color: palette.error }]}>{unlockError}</Text>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Unlock with biometrics"
                    onPress={unlockWithBiometrics}
                    style={({ pressed }) => [
                      styles.unlockButton,
                      {
                        backgroundColor: palette.primaryContainer,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.unlockButtonText,
                        { color: palette.onPrimaryContainer },
                      ]}
                    >
                      Unlock Portfolio
                    </Text>
                  </Pressable>
                </View>
              </View>
            </AtmosphericBackground>
          </View>
        )}

        {showSwitcherPrivacyOverlay && (
          <View style={styles.overlayWrap}>
            <AtmosphericBackground>
              <View style={styles.overlayCenter}>
                <View style={styles.privacyCenter}>
                  <View
                    style={[
                      styles.iconBadge,
                      {
                        backgroundColor: palette.iconSurfaceBg,
                        borderColor: palette.iconSurfaceBorder,
                      },
                    ]}
                  >
                    <ShieldCheck size={32} color={palette.primary} />
                  </View>
                  <Text style={[styles.title, { color: palette.primary }]}>SLOT TRACKER</Text>
                  <Text style={[styles.subtitle, { color: palette.onSurfaceVariant }]}>
                    Protected View
                  </Text>
                </View>
              </View>
            </AtmosphericBackground>
          </View>
        )}
      </View>
    </SecurityContext.Provider>
  );
}

export function useSecurity(): SecurityContextValue {
  const ctx = useContext(SecurityContext);
  if (!ctx) {
    throw new Error("useSecurity must be used within SecurityProvider");
  }
  return ctx;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlayWrap: {
    ...(StyleSheet.absoluteFill as object),
    zIndex: 9999,
  },
  overlayCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xxl,
  },
  privacyCenter: {
    alignItems: "center",
    gap: Spacing.md,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.xxl,
    alignItems: "center",
    gap: Spacing.md,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  title: {
    fontFamily: FontFamily.soraBold,
    fontSize: 20,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  errorText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 12,
    textAlign: "center",
  },
  unlockButton: {
    marginTop: Spacing.sm,
    width: "100%",
    height: 50,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  unlockButtonText: {
    fontFamily: FontFamily.soraBold,
    fontSize: 14,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
});
