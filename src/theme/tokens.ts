import { Easing, cubicBezier } from "react-native-reanimated";

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 28,
  full: 9999,
} as const;

export const FontFamily = {
  soraRegular: "Sora_400Regular",
  soraSemiBold: "Sora_600SemiBold",
  soraBold: "Sora_700Bold",
  soraExtraBold: "Sora_800ExtraBold",
  dmRegular: "DMSans_400Regular",
  dmMedium: "DMSans_500Medium",
  dmBold: "DMSans_700Bold",
} as const;

export const Motion = {
  pressMs: 120,
  fastMs: 180,
  baseMs: 260,
  chartRevealMs: 520,
  countMs: 500,
  cssEaseOut: cubicBezier(0.23, 1, 0.32, 1),
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  easeInOut: Easing.bezier(0.77, 0, 0.175, 1),
  springSettle: { duration: 360, dampingRatio: 1 },
  springBounce: { duration: 340, dampingRatio: 0.8 },
} as const;
