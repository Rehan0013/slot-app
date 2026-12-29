import React from "react";
import { StyleSheet, View } from "react-native";
import LinearGradient from "react-native-linear-gradient";
import Svg, {
  Circle,
  Defs,
  Path,
  Pattern,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";

export const AtmosphericBackground = React.memo(function AtmosphericBackground({
  children,
}: {
  children: React.ReactNode;
}) {
  const { palette, isDark } = useAppTheme();
  const { useStaticBackgrounds } = useBatteryAndMotion();

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <LinearGradient
        colors={[
          palette.backgroundGradientTop,
          palette.backgroundGradientMid,
          palette.backgroundGradientBottom,
        ]}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFill}
      />

      {!useStaticBackgrounds && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 400 860"
            preserveAspectRatio="xMidYMid slice"
          >
            <Defs>
              <Pattern id="dotMatrix" width="20" height="20" patternUnits="userSpaceOnUse">
                <Circle
                  cx="2"
                  cy="2"
                  r="1.05"
                  fill={palette.backgroundDot}
                  fillOpacity={isDark ? "0.11" : "0.08"}
                />
              </Pattern>
              <RadialGradient id="bokehOne" cx="18%" cy="14%" r="48%">
                <Stop
                  offset="0%"
                  stopColor={isDark ? "#5B6DFF" : "#7B8EFF"}
                  stopOpacity={isDark ? "0.26" : "0.22"}
                />
                <Stop offset="100%" stopColor={palette.background} stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id="bokehTwo" cx="86%" cy="68%" r="45%">
                <Stop
                  offset="0%"
                  stopColor={palette.secondaryContainer}
                  stopOpacity={isDark ? "0.18" : "0.14"}
                />
                <Stop offset="100%" stopColor={palette.background} stopOpacity="0" />
              </RadialGradient>
            </Defs>

            <Rect width="400" height="860" fill="url(#dotMatrix)" />
            <Rect width="400" height="860" fill="url(#bokehOne)" />
            <Rect width="400" height="860" fill="url(#bokehTwo)" />

            <Circle
              cx="330"
              cy="120"
              r="175"
              fill="none"
              stroke={palette.backgroundArc}
              strokeWidth="1"
              strokeOpacity={isDark ? "0.18" : "0.14"}
            />
            <Circle
              cx="330"
              cy="120"
              r="245"
              fill="none"
              stroke={palette.backgroundArc}
              strokeWidth="0.8"
              strokeDasharray="6 8"
              strokeOpacity={isDark ? "0.12" : "0.10"}
            />
            <Path
              d="M -40 280 Q 150 180 440 250"
              fill="none"
              stroke={palette.backgroundArc}
              strokeWidth="1.2"
              strokeOpacity={isDark ? "0.16" : "0.13"}
            />
            <Path
              d="M -30 560 Q 190 470 430 610"
              fill="none"
              stroke={palette.secondaryContainer}
              strokeWidth="1"
              strokeOpacity={isDark ? "0.16" : "0.12"}
            />
            <Circle
              cx="50"
              cy="740"
              r="150"
              fill="none"
              stroke={palette.backgroundArc}
              strokeWidth="1"
              strokeOpacity={isDark ? "0.12" : "0.10"}
            />
            <Path
              d="M 342 96 L 345 103 L 352 106 L 345 109 L 342 116 L 339 109 L 332 106 L 339 103 Z"
              fill={palette.backgroundArc}
              fillOpacity={isDark ? "0.32" : "0.22"}
            />
            <Path
              d="M 52 384 L 54 389 L 59 391 L 54 393 L 52 398 L 50 393 L 45 391 L 50 389 Z"
              fill={palette.secondaryContainer}
              fillOpacity={isDark ? "0.24" : "0.18"}
            />
          </Svg>
        </View>
      )}

      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
