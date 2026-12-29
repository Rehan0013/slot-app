import React from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { Motion } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PressableScaleProps extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;
  scaleTo?: number;
  hoverScaleTo?: number;
}

export function PressableScale({
  children,
  style,
  haptic = false,
  scaleTo = 0.97,
  hoverScaleTo = 1.015,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: PressableScaleProps) {
  const { shouldReduceMotion } = useBatteryAndMotion();
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  const hoverGesture = Gesture.Hover()
    .onBegin(() => {
      if (!shouldReduceMotion && !disabled) {
        scale.set(withSpring(hoverScaleTo, { duration: 180, dampingRatio: 0.9 }));
        translateY.set(withSpring(-1.5, { duration: 180, dampingRatio: 0.9 }));
      }
    })
    .onFinalize(() => {
      if (!shouldReduceMotion) {
        scale.set(withSpring(1, { duration: 180, dampingRatio: 0.9 }));
        translateY.set(withSpring(0, { duration: 180, dampingRatio: 0.9 }));
      }
    });

  return (
    <GestureDetector gesture={hoverGesture}>
      <AnimatedPressable
        disabled={disabled}
        onPressIn={(e) => {
          if (!shouldReduceMotion && !disabled) {
            scale.set(withTiming(scaleTo, { duration: Motion.pressMs, easing: Motion.easeOut }));
            translateY.set(withTiming(0, { duration: Motion.pressMs }));
          }
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          if (!shouldReduceMotion) {
            scale.set(withTiming(1, { duration: Motion.pressMs, easing: Motion.easeOut }));
          }
          onPressOut?.(e);
        }}
        onPress={(e) => {
          if (haptic && !disabled) {
            haptics.impactLight();
          }
          onPress?.(e);
        }}
        style={[animatedStyle, style]}
        {...rest}
      >
        {children}
      </AnimatedPressable>
    </GestureDetector>
  );
}
