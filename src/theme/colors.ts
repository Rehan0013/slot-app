export interface ThemePalette {
  mode: "light" | "dark";
  background: string;
  backgroundGradientTop: string;
  backgroundGradientMid: string;
  backgroundGradientBottom: string;
  backgroundArc: string;
  backgroundDot: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  onSurfaceVariant: string;
  surfaceContainer: string;
  surfaceContainerLow: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  glassBg: string;
  glassBgElevated: string;
  glassBorder: string;
  inputBg: string;
  inputBorder: string;
  outline: string;
  outlineVariant: string;
  primary: string;
  primaryContainer: string;
  onPrimary: string;
  onPrimaryContainer: string;
  primaryGlow: string;
  secondary: string;
  secondaryContainer: string;
  onSecondary: string;
  secondaryGlow: string;
  tertiary: string;
  tertiaryContainer: string;
  onTertiary: string;
  error: string;
  errorContainer: string;
  onError: string;
  onErrorContainer: string;
  iconSurfaceBg: string;
  iconSurfaceBorder: string;
  heroSurface: string;
  heroSurfaceAlt: string;
  heroBorder: string;
  heroText: string;
  heroMuted: string;
  heroChipBg: string;
  navBarBg: string;
  navBarBorder: string;
  navActiveBg: string;
  navActiveText: string;
  navInactiveText: string;
}

export const LightPalette: ThemePalette = {
  mode: "light",
  background: "#EAEFFA",
  backgroundGradientTop: "#D6E0F5",
  backgroundGradientMid: "#EBF0FA",
  backgroundGradientBottom: "#F7F9FE",
  backgroundArc: "#5868D8",
  backgroundDot: "#161E38",
  onBackground: "#0C1020",
  surface: "#FFFFFF",
  onSurface: "#0C1020",
  onSurfaceVariant: "#4A546E",
  surfaceContainer: "#EDF1FA",
  surfaceContainerLow: "#F4F7FC",
  surfaceContainerHigh: "#DCE3F3",
  surfaceContainerHighest: "#C8D2EA",
  glassBg: "rgba(255, 255, 255, 0.85)",
  glassBgElevated: "rgba(255, 255, 255, 0.95)",
  glassBorder: "rgba(18, 28, 56, 0.09)",
  inputBg: "rgba(18, 28, 56, 0.04)",
  inputBorder: "rgba(18, 28, 56, 0.12)",
  outline: "#6B7692",
  outlineVariant: "#C6CFE5",
  primary: "#3D4EE6",
  primaryContainer: "#5668FF",
  onPrimary: "#FFFFFF",
  onPrimaryContainer: "#FFFFFF",
  primaryGlow: "rgba(86, 104, 255, 0.22)",
  secondary: "#0284C7",
  secondaryContainer: "#0EA5E9",
  onSecondary: "#FFFFFF",
  secondaryGlow: "rgba(14, 165, 233, 0.15)",
  tertiary: "#7E22CE",
  tertiaryContainer: "#9333EA",
  onTertiary: "#FFFFFF",
  error: "#E11D48",
  errorContainer: "rgba(225, 29, 72, 0.11)",
  onError: "#FFFFFF",
  onErrorContainer: "#9F1239",
  iconSurfaceBg: "rgba(61, 78, 230, 0.11)",
  iconSurfaceBorder: "rgba(61, 78, 230, 0.24)",
  heroSurface: "rgba(255, 255, 255, 0.95)",
  heroSurfaceAlt: "#E8EEFC",
  heroBorder: "rgba(61, 78, 230, 0.18)",
  heroText: "#0C1020",
  heroMuted: "#4A546E",
  heroChipBg: "rgba(61, 78, 230, 0.07)",
  navBarBg: "rgba(255, 255, 255, 0.95)",
  navBarBorder: "rgba(61, 78, 230, 0.16)",
  navActiveBg: "#4F60F8",
  navActiveText: "#FFFFFF",
  navInactiveText: "#5A6480",
};

export const DarkPalette: ThemePalette = {
  mode: "dark",
  background: "#070912",
  backgroundGradientTop: "#131C38",
  backgroundGradientMid: "#090D1C",
  backgroundGradientBottom: "#04060C",
  backgroundArc: "#7A8BFF",
  backgroundDot: "#CBD5F7",
  onBackground: "#EEF2FF",
  surface: "#0F1424",
  onSurface: "#EEF2FF",
  onSurfaceVariant: "#99A5C4",
  surfaceContainer: "#141A2E",
  surfaceContainerLow: "#0E1322",
  surfaceContainerHigh: "#1B233D",
  surfaceContainerHighest: "#253052",
  glassBg: "rgba(19, 25, 44, 0.80)",
  glassBgElevated: "rgba(24, 32, 56, 0.92)",
  glassBorder: "rgba(255, 255, 255, 0.09)",
  inputBg: "rgba(0, 0, 0, 0.42)",
  inputBorder: "rgba(255, 255, 255, 0.12)",
  outline: "#7A86A6",
  outlineVariant: "#2B3554",
  primary: "#8FA0FF",
  primaryContainer: "#5B6DFF",
  onPrimary: "#FFFFFF",
  onPrimaryContainer: "#FFFFFF",
  primaryGlow: "rgba(91, 109, 255, 0.28)",
  secondary: "#38D4F5",
  secondaryContainer: "#0EA5E9",
  onSecondary: "#FFFFFF",
  secondaryGlow: "rgba(56, 212, 245, 0.18)",
  tertiary: "#C084FC",
  tertiaryContainer: "#9333EA",
  onTertiary: "#FFFFFF",
  error: "#FB7185",
  errorContainer: "rgba(251, 113, 133, 0.16)",
  onError: "#FFFFFF",
  onErrorContainer: "#FFE4E8",
  iconSurfaceBg: "rgba(91, 109, 255, 0.16)",
  iconSurfaceBorder: "rgba(143, 160, 255, 0.34)",
  heroSurface: "#0D1326",
  heroSurfaceAlt: "#182242",
  heroBorder: "rgba(143, 160, 255, 0.26)",
  heroText: "#F5F7FF",
  heroMuted: "#9BA7C7",
  heroChipBg: "rgba(255, 255, 255, 0.07)",
  navBarBg: "rgba(13, 19, 38, 0.96)",
  navBarBorder: "rgba(143, 160, 255, 0.26)",
  navActiveBg: "#5B6DFF",
  navActiveText: "#FFFFFF",
  navInactiveText: "#8C98B8",
};
