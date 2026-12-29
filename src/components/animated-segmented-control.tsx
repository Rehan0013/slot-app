import React, { useEffect, useState } from "react";
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { FontFamily, Radius } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";

export interface SegmentedOption<T extends string> {
  key: T;
  label: string;
  renderIcon?: (selected: boolean, color: string) => React.ReactNode;
}

interface AnimatedSegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
  pillRadius?: number;
  compact?: boolean;
}

const TRACK_PADDING = 4;

export function AnimatedSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
  pillRadius = Radius.full,
  compact = false,
}: AnimatedSegmentedControlProps<T>) {
  const { palette, isDark } = useAppTheme();
  const { shouldReduceMotion } = useBatteryAndMotion();

  const [containerWidth, setContainerWidth] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.key === value)
  );
  const segmentWidth =
    containerWidth > 0 ? (containerWidth - TRACK_PADDING * 2) / options.length : 0;

  const indicatorX = useSharedValue(0);
  const hoverX = useSharedValue(0);
  const hoverOpacity = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth <= 0) return;
    const targetX = selectedIndex * segmentWidth;
    if (shouldReduceMotion) {
      indicatorX.set(targetX);
    } else {
      indicatorX.set(
        withSpring(targetX, {
          duration: 280,
          dampingRatio: 0.88,
        })
      );
    }
  }, [selectedIndex, segmentWidth, shouldReduceMotion, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
  }));

  const hoverPillStyle = useAnimatedStyle(() => ({
    opacity: hoverOpacity.get(),
    transform: [{ translateX: hoverX.get() }],
  }));

  const updateHover = (x: number, active: boolean) => {
    if (!active || segmentWidth <= 0) {
      hoverOpacity.set(withTiming(0, { duration: 140 }));
      scheduleOnRN(setHoveredIdx, null);
      return;
    }
    const clampedIdx = Math.max(
      0,
      Math.min(options.length - 1, Math.floor((x - TRACK_PADDING) / segmentWidth))
    );
    const targetHoverX = clampedIdx * segmentWidth;
    hoverOpacity.set(withTiming(1, { duration: 140 }));
    hoverX.set(
      shouldReduceMotion
        ? targetHoverX
        : withSpring(targetHoverX, { duration: 220, dampingRatio: 0.9 })
    );
    scheduleOnRN(setHoveredIdx, clampedIdx);
  };

  const hoverGesture = Gesture.Hover()
    .onBegin((e) => {
      updateHover(e.x, true);
    })
    .onUpdate((e) => {
      updateHover(e.x, true);
    })
    .onFinalize(() => {
      updateHover(0, false);
    });

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - containerWidth) > 1) {
      setContainerWidth(w);
      const sw = (w - TRACK_PADDING * 2) / options.length;
      indicatorX.set(selectedIndex * sw);
    }
  };

  return (
    <GestureDetector gesture={hoverGesture}>
      <View
        onLayout={handleLayout}
        style={[
          styles.track,
          {
            borderRadius: pillRadius,
            backgroundColor: palette.inputBg,
            borderColor: palette.glassBorder,
          },
          style,
        ]}
      >
        {segmentWidth > 0 && (
          <>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.floatingPill,
                {
                  width: segmentWidth,
                  borderRadius: Math.max(Radius.sm, pillRadius - 3),
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.08)"
                    : "rgba(18, 28, 56, 0.06)",
                },
                hoverPillStyle,
              ]}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.floatingPill,
                {
                  width: segmentWidth,
                  borderRadius: Math.max(Radius.sm, pillRadius - 3),
                  backgroundColor: palette.primaryContainer,
                  boxShadow: `0 4px 14px ${palette.primaryGlow}`,
                },
                indicatorStyle,
              ]}
            />
          </>
        )}

        {options.map((opt, idx) => {
          const selected = opt.key === value;
          const isHovered = hoveredIdx === idx && !selected;
          const color = selected
            ? palette.onPrimaryContainer
            : isHovered
              ? palette.onSurface
              : palette.onSurfaceVariant;

          return (
            <Pressable
              key={opt.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => {
                if (opt.key !== value) {
                  haptics.selection();
                  onChange(opt.key);
                }
              }}
              style={({ pressed }) => [
                styles.segment,
                compact ? styles.segmentCompact : styles.segmentRegular,
                pressed && !selected && { opacity: 0.72 },
              ]}
            >
              <View style={styles.innerRow}>
                {opt.renderIcon?.(selected, color)}
                <Text
                  style={[
                    styles.label,
                    compact && styles.labelCompact,
                    { color },
                  ]}
                  numberOfLines={1}
                >
                  {opt.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    borderWidth: 1,
    padding: TRACK_PADDING,
    position: "relative",
    overflow: "hidden",
  },
  floatingPill: {
    position: "absolute",
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  segmentRegular: {
    paddingVertical: 11,
    paddingHorizontal: 8,
  },
  segmentCompact: {
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  innerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  label: {
    fontFamily: FontFamily.dmBold,
    fontSize: 11.5,
    letterSpacing: 0.6,
  },
  labelCompact: {
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
});
