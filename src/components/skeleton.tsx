import React, { useEffect } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { Radius, Spacing } from "@/theme/tokens";

export function SkeletonBox({
  width = "100%",
  height = 16,
  borderRadius = Radius.md,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { palette } = useAppTheme();
  const { allowLoopingAnimations } = useBatteryAndMotion();
  const opacity = useSharedValue(0.55);

  useEffect(() => {
    if (allowLoopingAnimations) {
      opacity.set(
        withRepeat(
          withSequence(
            withTiming(0.28, { duration: 750 }),
            withTiming(0.65, { duration: 750 })
          ),
          -1,
          true
        )
      );
    } else {
      cancelAnimation(opacity);
      opacity.set(0.45);
    }
    return () => cancelAnimation(opacity);
  }, [allowLoopingAnimations, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          borderCurve: "continuous",
          backgroundColor: palette.surfaceContainerHigh,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <View style={styles.container}>
      <SkeletonBox height={140} borderRadius={Radius.xxl} />
      <View style={styles.row}>
        <SkeletonBox width="48%" height={84} borderRadius={Radius.lg} />
        <SkeletonBox width="48%" height={84} borderRadius={Radius.lg} />
      </View>
      <SkeletonBox height={220} borderRadius={Radius.xl} />
      <SkeletonBox height={132} borderRadius={Radius.xl} />
      <SkeletonBox height={132} borderRadius={Radius.xl} />
    </View>
  );
}

export function SlotListSkeleton() {
  return (
    <View style={styles.container}>
      <SkeletonBox height={136} borderRadius={Radius.xl} />
      <SkeletonBox height={136} borderRadius={Radius.xl} />
      <SkeletonBox height={136} borderRadius={Radius.xl} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.lg,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
