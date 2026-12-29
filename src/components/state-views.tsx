import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AlertTriangle, BatteryCharging, Inbox, RefreshCw, WifiOff } from "lucide-react-native";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { GlassCard } from "./glass-card";

export function OfflineBanner() {
  const { isOnline } = useBatteryAndMotion();
  const { palette } = useAppTheme();

  if (isOnline) return null;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: palette.errorContainer,
          borderColor: palette.error,
        },
      ]}
    >
      <WifiOff size={15} color={palette.onErrorContainer} />
      <Text style={[styles.bannerText, { color: palette.onErrorContainer }]}>
        Offline — showing cached data where available
      </Text>
    </View>
  );
}

export function PowerSaverNotice() {
  const { isPowerSaver, batteryLevel } = useBatteryAndMotion();
  const { palette } = useAppTheme();

  if (!isPowerSaver) return null;

  const pct = batteryLevel >= 0 ? ` (${Math.round(batteryLevel * 100)}%)` : "";

  return (
    <View
      style={[
        styles.powerBanner,
        {
          backgroundColor: palette.surfaceContainerHigh,
          borderColor: palette.outlineVariant,
        },
      ]}
    >
      <BatteryCharging size={14} color={palette.primary} />
      <Text style={[styles.powerText, { color: palette.onSurfaceVariant }]}>
        Power Saver active{pct} — animations & background sync reduced
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { palette } = useAppTheme();

  return (
    <GlassCard waveAccent style={styles.stateCard}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: palette.surfaceContainerHigh, borderColor: palette.glassBorder },
        ]}
      >
        <Inbox size={26} color={palette.outline} />
      </View>
      <Text style={[styles.stateTitle, { color: palette.onSurface }]}>{title}</Text>
      {description && (
        <Text style={[styles.stateDesc, { color: palette.onSurfaceVariant }]}>
          {description}
        </Text>
      )}
      {actionLabel && onAction && (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [
            styles.retryBtn,
            { backgroundColor: palette.primaryContainer, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={[styles.retryText, { color: palette.onPrimaryContainer }]}>
            {actionLabel}
          </Text>
        </Pressable>
      )}
    </GlassCard>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { palette } = useAppTheme();

  return (
    <GlassCard waveAccent style={styles.stateCard}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: palette.errorContainer, borderColor: palette.error },
        ]}
      >
        <AlertTriangle size={24} color={palette.error} />
      </View>
      <Text style={[styles.stateTitle, { color: palette.onSurface }]}>
        Something went wrong
      </Text>
      <Text style={[styles.stateDesc, { color: palette.onSurfaceVariant }]}>{message}</Text>
      {onRetry && (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryBtn,
            { backgroundColor: palette.primaryContainer, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <RefreshCw size={14} color={palette.onPrimaryContainer} />
          <Text style={[styles.retryText, { color: palette.onPrimaryContainer }]}>
            Try Again
          </Text>
        </Pressable>
      )}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  bannerText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    flex: 1,
  },
  powerBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: "flex-start",
    marginBottom: Spacing.md,
  },
  powerText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 11,
  },
  stateCard: {
    alignItems: "center",
    paddingVertical: Spacing.xxxl,
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  stateTitle: {
    fontFamily: FontFamily.soraSemiBold,
    fontSize: 16,
    textAlign: "center",
  },
  stateDesc: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 260,
  },
  retryBtn: {
    marginTop: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.full,
  },
  retryText: {
    fontFamily: FontFamily.soraBold,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
});
