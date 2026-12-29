import React, { useEffect } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";

interface BootSplashScreenProps {
  ready: boolean;
  onFinish: () => void;
}

export function BootSplashScreen({ ready, onFinish }: BootSplashScreenProps) {
  const { palette } = useAppTheme();
  const { shouldReduceMotion } = useBatteryAndMotion();

  const containerOpacity = useSharedValue(1);
  const logoScale = useSharedValue(shouldReduceMotion ? 1 : 0.9);
  const logoOpacity = useSharedValue(shouldReduceMotion ? 1 : 0);
  const progressPct = useSharedValue(shouldReduceMotion ? 100 : 14);

  useEffect(() => {
    if (shouldReduceMotion) {
      logoScale.set(1);
      logoOpacity.set(1);
      progressPct.set(100);
      return;
    }

    logoOpacity.set(
      withTiming(1, { duration: 280, easing: Easing.bezier(0.23, 1, 0.32, 1) })
    );
    logoScale.set(withSpring(1, { duration: 420, dampingRatio: 0.84 }));
    progressPct.set(
      withTiming(78, { duration: 520, easing: Easing.bezier(0.23, 1, 0.32, 1) })
    );
  }, [shouldReduceMotion, logoOpacity, logoScale, progressPct]);

  useEffect(() => {
    if (!ready) return;

    if (shouldReduceMotion) {
      containerOpacity.set(
        withTiming(0, { duration: 150 }, (finished) => {
          if (finished) scheduleOnRN(onFinish);
        })
      );
      return;
    }

    progressPct.set(
      withTiming(100, { duration: 280, easing: Easing.bezier(0.23, 1, 0.32, 1) })
    );

    containerOpacity.set(
      withDelay(
        420,
        withTiming(
          0,
          { duration: 240, easing: Easing.bezier(0.23, 1, 0.32, 1) },
          (finished) => {
            if (finished) {
              scheduleOnRN(onFinish);
            }
          }
        )
      )
    );
  }, [ready, shouldReduceMotion, containerOpacity, progressPct, onFinish]);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.get(),
  }));

  const emblemStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.get(),
    transform: [{ scale: logoScale.get() }],
  }));

  const progressFillStyle = useAnimatedStyle(() => ({
    width: `${progressPct.get()}%`,
  }));

  return (
    <Animated.View style={[styles.overlay, rootStyle]}>
      <AtmosphericBackground>
        <View style={styles.center}>
          <Animated.View style={[styles.emblemWrap, emblemStyle]}>
            <View
              style={[
                styles.outerHalo,
                { borderColor: palette.iconSurfaceBorder },
              ]}
            >
              <View
                style={[
                  styles.logoBox,
                  {
                    backgroundColor: palette.iconSurfaceBg,
                    borderColor: palette.primaryContainer,
                    boxShadow: `0 16px 40px ${palette.primaryGlow}`,
                  },
                ]}
              >
                <Image
                  source={require("../../assets/icon.png")}
                  style={styles.logoImg}
                  resizeMode="cover"
                />
              </View>
            </View>

            <Text style={[styles.title, { color: palette.onSurface }]}>
              SLOT TRACKER
            </Text>
            <Text style={[styles.subtitle, { color: palette.primary }]}>
              PORTFOLIO & RETURN LEDGER
            </Text>
          </Animated.View>

          <View style={styles.footerLoader}>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: palette.surfaceContainerHigh },
              ]}
            >
              <Animated.View
                style={[
                  styles.progressFill,
                  { backgroundColor: palette.primaryContainer },
                  progressFillStyle,
                ]}
              />
            </View>
            <Text style={[styles.statusText, { color: palette.onSurfaceVariant }]}>
              {ready ? "Workspace ready" : "Securing encrypted session..."}
            </Text>
          </View>
        </View>
      </AtmosphericBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...(StyleSheet.absoluteFill as object),
    zIndex: 99999,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
  },
  emblemWrap: {
    alignItems: "center",
    gap: Spacing.sm,
  },
  outerHalo: {
    padding: 10,
    borderRadius: Radius.xxl + 10,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  logoBox: {
    width: 96,
    height: 96,
    borderRadius: Radius.xxl,
    borderWidth: 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  title: {
    fontFamily: FontFamily.soraExtraBold,
    fontSize: 25,
    letterSpacing: 1.4,
    marginTop: 4,
  },
  subtitle: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10.5,
    letterSpacing: 2.4,
  },
  footerLoader: {
    position: "absolute",
    bottom: 64,
    width: "100%",
    maxWidth: 240,
    alignItems: "center",
    gap: Spacing.sm,
  },
  progressTrack: {
    width: "100%",
    height: 5,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: Radius.full,
  },
  statusText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 11.5,
  },
});
