import React, { useEffect, useState } from "react";
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import LinearGradient from "react-native-linear-gradient";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { BarChart3, History, LayoutDashboard, Settings } from "lucide-react-native";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";

const TAB_CONFIG: Record<
  string,
  { label: string; Icon: React.ComponentType<{ size?: number; color?: string }> }
> = {
  Dashboard: { label: "Home", Icon: LayoutDashboard },
  Activity: { label: "Slots", Icon: History },
  Analytics: { label: "Analytics", Icon: BarChart3 },
  Settings: { label: "Settings", Icon: Settings },
};

const PILL_PADDING = 6;
const TAB_GAP = 4;

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { palette, isDark } = useAppTheme();
  const { shouldReduceMotion } = useBatteryAndMotion();

  const [pillWidth, setPillWidth] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const visibleRoutes = state.routes.filter((r) => Boolean(TAB_CONFIG[r.name]));
  const tabCount = Math.max(1, visibleRoutes.length);
  const tabWidth =
    pillWidth > 0
      ? (pillWidth - PILL_PADDING * 2 - TAB_GAP * (tabCount - 1)) / tabCount
      : 0;

  const activeRouteKey = state.routes[state.index]?.key;
  const activeVisibleIdx = Math.max(
    0,
    visibleRoutes.findIndex((r) => r.key === activeRouteKey)
  );

  const activeX = useSharedValue(0);
  const hoverX = useSharedValue(0);
  const hoverOpacity = useSharedValue(0);

  useEffect(() => {
    if (tabWidth <= 0) return;
    const targetX = activeVisibleIdx * (tabWidth + TAB_GAP);
    if (shouldReduceMotion) {
      activeX.set(targetX);
    } else {
      activeX.set(
        withSpring(targetX, {
          duration: 300,
          dampingRatio: 0.86,
        })
      );
    }
  }, [activeVisibleIdx, tabWidth, shouldReduceMotion, activeX]);

  const activeIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: activeX.get() }],
  }));

  const hoverIndicatorStyle = useAnimatedStyle(() => ({
    opacity: hoverOpacity.get(),
    transform: [{ translateX: hoverX.get() }],
  }));

  const updateHover = (x: number, active: boolean) => {
    if (!active || tabWidth <= 0) {
      hoverOpacity.set(withTiming(0, { duration: 150 }));
      scheduleOnRN(setHoveredIdx, null);
      return;
    }
    const step = tabWidth + TAB_GAP;
    const idx = Math.max(0, Math.min(tabCount - 1, Math.floor((x - PILL_PADDING) / step)));
    const targetX = idx * step;
    hoverOpacity.set(withTiming(1, { duration: 140 }));
    hoverX.set(
      shouldReduceMotion
        ? targetX
        : withSpring(targetX, { duration: 220, dampingRatio: 0.9 })
    );
    scheduleOnRN(setHoveredIdx, idx);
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
    if (w > 0 && Math.abs(w - pillWidth) > 1) {
      setPillWidth(w);
      const tw = (w - PILL_PADDING * 2 - TAB_GAP * (tabCount - 1)) / tabCount;
      activeX.set(activeVisibleIdx * (tw + TAB_GAP));
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}
    >
      <GestureDetector gesture={hoverGesture}>
        <View
          onLayout={handleLayout}
          style={[
            styles.pill,
            {
              backgroundColor: palette.navBarBg,
              borderColor: palette.navBarBorder,
              boxShadow: isDark
                ? "0 14px 32px rgba(0, 0, 0, 0.44)"
                : "0 10px 28px rgba(18, 28, 56, 0.14)",
            },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? [
                    "rgba(91, 109, 255, 0)",
                    "rgba(143, 160, 255, 0.55)",
                    "rgba(56, 212, 245, 0.45)",
                    "rgba(91, 109, 255, 0)",
                  ]
                : [
                    "rgba(86, 104, 255, 0)",
                    "rgba(86, 104, 255, 0.35)",
                    "rgba(14, 165, 233, 0.30)",
                    "rgba(86, 104, 255, 0)",
                  ]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topRimGlow}
          />

          {tabWidth > 0 && (
            <>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.slidingPill,
                  {
                    width: tabWidth,
                    backgroundColor: isDark
                      ? "rgba(255, 255, 255, 0.08)"
                      : "rgba(61, 78, 230, 0.10)",
                  },
                  hoverIndicatorStyle,
                ]}
              />
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.slidingPill,
                  {
                    width: tabWidth,
                    backgroundColor: palette.navActiveBg,
                    boxShadow: `0 4px 14px ${palette.primaryGlow}`,
                  },
                  activeIndicatorStyle,
                ]}
              />
            </>
          )}

          {visibleRoutes.map((route, index) => {
            const cfg = TAB_CONFIG[route.name];
            if (!cfg) return null;

            const { options } = descriptors[route.key];
            const isFocused = activeVisibleIdx === index;
            const isHovered = hoveredIdx === index && !isFocused;
            const Icon = cfg.Icon;

            const tint = isFocused
              ? palette.navActiveText
              : isHovered
                ? palette.onSurface
                : palette.navInactiveText;

            const onPress = () => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                haptics.selection();
                navigation.navigate(route.name, route.params);
              }
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? cfg.label}
                onPress={onPress}
                style={({ pressed }) => [
                  styles.tabItem,
                  pressed && !isFocused && { opacity: 0.72 },
                ]}
              >
                <Icon size={18} color={tint} />
                <Text
                  style={[
                    styles.label,
                    {
                      color: tint,
                      fontFamily: isFocused ? FontFamily.dmBold : FontFamily.dmMedium,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {cfg.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    maxWidth: 480,
    borderRadius: Radius.full,
    borderWidth: 1,
    padding: PILL_PADDING,
    gap: TAB_GAP,
    overflow: "hidden",
    position: "relative",
  },
  topRimGlow: {
    position: "absolute",
    top: 0,
    left: 24,
    right: 24,
    height: 1.5,
  },
  slidingPill: {
    position: "absolute",
    top: PILL_PADDING,
    bottom: PILL_PADDING,
    left: PILL_PADDING,
    borderRadius: Radius.full,
  },
  tabItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: Radius.full,
    zIndex: 2,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
