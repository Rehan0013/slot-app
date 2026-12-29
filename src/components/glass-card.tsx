import React, { useId } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, Line, Path, Pattern, Rect } from "react-native-svg";
import { useAppTheme } from "@/providers/theme-provider";
import { Radius, Spacing } from "@/theme/tokens";

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  accentStripe?: boolean;
  waveAccent?: boolean;
  accentColor?: string;
  noPadding?: boolean;
}

export const GlassCard = React.memo(function GlassCard({
  children,
  style,
  elevated = false,
  accentStripe = false,
  waveAccent = false,
  accentColor,
  noPadding = false,
}: GlassCardProps) {
  const { palette, isDark } = useAppTheme();
  const uid = useId().replace(/:/g, "");
  const stripeId = `diagStripe_${uid}`;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? palette.glassBgElevated : palette.glassBg,
          borderColor: palette.glassBorder,
          boxShadow: isDark
            ? "0 10px 28px rgba(0, 0, 0, 0.36)"
            : "0 6px 20px rgba(18, 28, 56, 0.06)",
        },
        !noPadding && styles.padded,
        style,
      ]}
    >
      {accentStripe && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern
                id={stripeId}
                width="12"
                height="12"
                patternTransform="rotate(42 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <Line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="12"
                  stroke={accentColor || palette.primary}
                  strokeWidth="4"
                  strokeOpacity={isDark ? "0.10" : "0.085"}
                />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${stripeId})`} />
          </Svg>
        </View>
      )}

      {waveAccent && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 360 180"
            preserveAspectRatio="none"
          >
            <Path
              d="M -20 140 C 70 70, 180 175, 380 40"
              fill="none"
              stroke={accentColor || palette.primary}
              strokeWidth="1.2"
              strokeOpacity={isDark ? "0.22" : "0.16"}
            />
            <Path
              d="M 40 190 C 140 110, 240 155, 380 85"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1"
              strokeOpacity={isDark ? "0.16" : "0.12"}
            />
          </Svg>
        </View>
      )}

      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  padded: {
    padding: Spacing.lg,
  },
});
