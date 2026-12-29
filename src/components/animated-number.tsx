import React, { useEffect, useState } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";
import {
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { Motion } from "@/theme/tokens";

interface AnimatedNumberProps {
  value: number;
  formatter: (val: number) => string;
  style?: StyleProp<TextStyle>;
  masked?: boolean;
  maskText?: string;
}

export function AnimatedNumber({
  value,
  formatter,
  style,
  masked = false,
  maskText = "••••••",
}: AnimatedNumberProps) {
  const { shouldReduceMotion } = useBatteryAndMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const animatedVal = useSharedValue(value);

  useEffect(() => {
    if (shouldReduceMotion || masked) {
      animatedVal.set(value);
      setDisplayValue(value);
      return;
    }
    animatedVal.set(
      withTiming(value, {
        duration: Motion.countMs,
        easing: Motion.easeOut,
      })
    );
  }, [value, shouldReduceMotion, masked, animatedVal]);

  useAnimatedReaction(
    () => Math.round(animatedVal.get()),
    (rounded, prev) => {
      if (rounded !== prev) {
        scheduleOnRN(setDisplayValue, rounded);
      }
    }
  );

  return (
    <Text style={style} numberOfLines={1} adjustsFontSizeToFit>
      {masked ? maskText : formatter(displayValue)}
    </Text>
  );
}
