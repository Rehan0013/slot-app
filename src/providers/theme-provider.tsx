import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Easing,
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { DarkPalette, LightPalette, type ThemePalette } from "@/theme/colors";

export type ThemeMode = "system" | "light" | "dark";

const THEME_STORAGE_KEY = "slot_tracker_theme_mode";

interface ThemeContextValue {
  themeMode: ThemeMode;
  isDark: boolean;
  palette: ThemePalette;
  rootTransitionOpacity: SharedValue<number>;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  isThemeHydrated: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const reducedMotion = useReducedMotion();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [isThemeHydrated, setIsThemeHydrated] = useState(false);

  const isDark =
    themeMode === "system" ? systemScheme !== "light" : themeMode === "dark";

  const rootTransitionOpacity = useSharedValue(1);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (!mounted) return;
        if (saved === "light" || saved === "dark" || saved === "system") {
          setThemeModeState(saved);
        }
      })
      .finally(() => {
        if (mounted) setIsThemeHydrated(true);
      });
    return () => {
      mounted = false;
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      rootTransitionOpacity.set(1);
      return;
    }
    rootTransitionOpacity.set(
      withTiming(1, {
        duration: 240,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
      })
    );
  }, [isDark, reducedMotion, rootTransitionOpacity]);

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => {});
      const nextIsDark =
        mode === "system" ? systemScheme !== "light" : mode === "dark";

      if (reducedMotion || nextIsDark === isDark) {
        setThemeModeState(mode);
        return;
      }

      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
      rootTransitionOpacity.set(
        withTiming(0.45, {
          duration: 100,
          easing: Easing.bezier(0.23, 1, 0.32, 1),
        })
      );
      switchTimerRef.current = setTimeout(() => {
        setThemeModeState(mode);
      }, 95);
    },
    [isDark, reducedMotion, rootTransitionOpacity, systemScheme]
  );

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = isDark ? "light" : "dark";
    setThemeMode(next);
  }, [isDark, setThemeMode]);

  const palette = useMemo(() => (isDark ? DarkPalette : LightPalette), [isDark]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      themeMode,
      isDark,
      palette,
      rootTransitionOpacity,
      setThemeMode,
      toggleTheme,
      isThemeHydrated,
    }),
    [themeMode, isDark, palette, rootTransitionOpacity, setThemeMode, toggleTheme, isThemeHydrated]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return ctx;
}
