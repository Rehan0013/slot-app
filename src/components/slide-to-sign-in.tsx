import React, { useCallback, useEffect } from "react";
import { ActivityIndicator, LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Check, ChevronsRight } from "lucide-react-native";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";

const TRACK_HEIGHT = 58;
const TRACK_PADDING = 6;
const THUMB_SIZE = 46;
const COMPLETION_THRESHOLD = 0.8;

export interface SlideToSignInProps {
  onComplete: () => void;
  isSubmitting: boolean;
  resetKey: number;
  disabled?: boolean;
  testID?: string;
}

export function SlideToSignIn({
  onComplete,
  isSubmitting,
  resetKey,
  disabled = false,
  testID,
}: SlideToSignInProps) {
  const { palette } = useAppTheme();
  const reducedMotion = useReducedMotion();

  const maxDragSv = useSharedValue(0);
  const translateX = useSharedValue(0);
  const hasCrossedSv = useSharedValue(false);
  const isDraggingSv = useSharedValue(false);
  const canDragSv = useSharedValue(false);

  const fireThresholdHaptic = useCallback(() => {
    haptics.selection();
  }, []);

  const triggerLogin = useCallback(() => {
    haptics.impactMedium();
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (isSubmitting) {
      const maxDrag = maxDragSv.get();
      if (maxDrag > 0) {
        translateX.set(
          reducedMotion
            ? maxDrag
            : withSpring(maxDrag, {
                duration: 280,
                dampingRatio: 0.9,
                overshootClamping: true,
                reduceMotion: ReduceMotion.System,
              })
        );
      }
    } else {
      hasCrossedSv.set(false);
      translateX.set(
        reducedMotion
          ? 0
          : withSpring(0, {
              duration: 360,
              dampingRatio: 0.85,
              overshootClamping: true,
              reduceMotion: ReduceMotion.System,
            })
      );
    }
  }, [hasCrossedSv, isSubmitting, maxDragSv, reducedMotion, resetKey, translateX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    const maxDrag = Math.max(0, width - TRACK_PADDING * 2 - THUMB_SIZE);
    maxDragSv.set(maxDrag);
    if (isSubmitting && maxDrag > 0) {
      translateX.set(maxDrag);
    }
  };

  const panGesture = Gesture.Pan()
    .enabled(!isSubmitting && !disabled)
    .activeOffsetX([-6, 6])
    .failOffsetY([-18, 18])
    .onStart((e) => {
      // Only allow dragging when grabbing the left circle (with comfortable thumb slop).
      const validStart = e.x <= TRACK_PADDING + THUMB_SIZE + 48;
      canDragSv.set(validStart);
      if (validStart) {
        isDraggingSv.set(true);
      }
    })
    .onUpdate((e) => {
      if (!canDragSv.get()) return;
      const maxDrag = maxDragSv.get();
      if (maxDrag <= 0) return;
      const clamped = Math.max(0, Math.min(maxDrag, e.translationX));
      translateX.set(clamped);

      const ratio = clamped / maxDrag;
      if (ratio >= COMPLETION_THRESHOLD && !hasCrossedSv.get()) {
        hasCrossedSv.set(true);
        scheduleOnRN(fireThresholdHaptic);
      } else if (ratio < COMPLETION_THRESHOLD && hasCrossedSv.get()) {
        hasCrossedSv.set(false);
      }
    })
    .onEnd((e) => {
      isDraggingSv.set(false);
      if (!canDragSv.get()) return;
      canDragSv.set(false);
      const maxDrag = maxDragSv.get();
      const ratio = maxDrag > 0 ? translateX.get() / maxDrag : 0;

      if (maxDrag > 0 && ratio >= COMPLETION_THRESHOLD) {
        hasCrossedSv.set(true);
        translateX.set(
          withSpring(maxDrag, {
            duration: 260,
            dampingRatio: 0.9,
            overshootClamping: true,
            velocity: e.velocityX,
            reduceMotion: ReduceMotion.System,
          })
        );
        scheduleOnRN(triggerLogin);
      } else {
        hasCrossedSv.set(false);
        translateX.set(
          withSpring(0, {
            duration: 360,
            dampingRatio: 0.85,
            overshootClamping: true,
            velocity: e.velocityX,
            reduceMotion: ReduceMotion.System,
          })
        );
      }
    })
    .onFinalize((_e, success) => {
      isDraggingSv.set(false);
      canDragSv.set(false);
      if (!success) {
        hasCrossedSv.set(false);
        translateX.set(
          withSpring(0, {
            duration: 340,
            dampingRatio: 0.85,
            overshootClamping: true,
            reduceMotion: ReduceMotion.System,
          })
        );
      }
    });

  const tapGesture = Gesture.Tap()
    .enabled(!isSubmitting && !disabled && !reducedMotion)
    .onEnd(() => {
      const maxDrag = maxDragSv.get();
      if (maxDrag <= 0) return;
      const nudge = Math.min(18, maxDrag * 0.08);
      scheduleOnRN(fireThresholdHaptic);
      translateX.set(
        withSequence(
          withTiming(nudge, { duration: 110 }),
          withSpring(0, {
            duration: 280,
            dampingRatio: 0.72,
            overshootClamping: true,
          })
        )
      );
    });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const thumbAnimStyle = useAnimatedStyle(() => {
    const scaleTarget = isDraggingSv.get() ? 1.05 : 1;
    return {
      transform: [
        { translateX: translateX.get() },
        {
          scale: withTiming(scaleTarget, { duration: 120 }),
        },
      ],
    };
  });

  const fillAnimStyle = useAnimatedStyle(() => {
    const maxDrag = maxDragSv.get();
    const x = translateX.get();
    const ratio = maxDrag > 0 ? Math.min(1, x / maxDrag) : 0;
    return {
      width: TRACK_PADDING * 2 + THUMB_SIZE + x,
      opacity: 0.12 + ratio * 0.18,
    };
  });

  const defaultLabelStyle = useAnimatedStyle(() => {
    const maxDrag = maxDragSv.get();
    const ratio = maxDrag > 0 ? translateX.get() / maxDrag : 0;
    const opacity = Math.max(0, 1 - ratio * 1.6);
    return { opacity };
  });

  const releaseLabelStyle = useAnimatedStyle(() => {
    const maxDrag = maxDragSv.get();
    const ratio = maxDrag > 0 ? translateX.get() / maxDrag : 0;
    const ready = ratio >= COMPLETION_THRESHOLD ? 1 : 0;
    return {
      opacity: withTiming(ready, { duration: 120 }),
    };
  });

  return (
    <GestureDetector gesture={composedGesture}>
      <View
        testID={testID}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={
          isSubmitting ? "Signing In" : "Slide to Sign In, drag right at least 80%"
        }
        accessibilityActions={[{ name: "activate", label: "Sign In" }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "activate" && !isSubmitting && !disabled) {
            onComplete();
          }
        }}
        onLayout={handleLayout}
        style={[
          styles.track,
          {
            backgroundColor: palette.primaryContainer,
            borderColor: palette.iconSurfaceBorder,
            opacity: isSubmitting ? 0.85 : 1,
            boxShadow: `0 10px 26px ${palette.primaryGlow}`,
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.progressFill,
            fillAnimStyle,
            { backgroundColor: "#FFFFFF" },
          ]}
        />

        <View pointerEvents="none" style={styles.labelLayer}>
          {isSubmitting ? (
            <Text style={[styles.labelText, { color: palette.onPrimaryContainer }]}>
              Signing In...
            </Text>
          ) : (
            <>
              <Animated.Text
                style={[
                  styles.labelText,
                  defaultLabelStyle,
                  { color: palette.onPrimaryContainer },
                ]}
              >
                Slide to Sign In
              </Animated.Text>
              <Animated.View style={[styles.releaseLabelWrap, releaseLabelStyle]}>
                <Check size={15} color={palette.onPrimaryContainer} strokeWidth={2.8} />
                <Text style={[styles.labelText, { color: palette.onPrimaryContainer }]}>
                  Release to Sign In
                </Text>
              </Animated.View>
            </>
          )}
        </View>

        <Animated.View
          style={[
            styles.thumb,
            thumbAnimStyle,
            {
              backgroundColor: "rgba(255, 255, 255, 0.24)",
              borderColor: "rgba(255, 255, 255, 0.42)",
            },
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={palette.onPrimaryContainer} />
          ) : (
            <ChevronsRight size={20} color={palette.onPrimaryContainer} />
          )}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  track: {
    height: TRACK_HEIGHT,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: TRACK_PADDING,
    justifyContent: "center",
    overflow: "hidden",
    marginTop: Spacing.xs,
  },
  progressFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: Radius.full,
  },
  labelLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  labelText: {
    fontFamily: FontFamily.soraBold,
    fontSize: 15.5,
    letterSpacing: 0.2,
  },
  releaseLabelWrap: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
