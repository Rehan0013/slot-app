import React, { useEffect } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { AlertTriangle, CheckCircle2, ShieldAlert, Sparkles } from "lucide-react-native";
import { GlassCard } from "@/components/glass-card";
import { PressableScale } from "@/components/pressable-scale";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";

export type ConfirmPopupTone = "primary" | "secondary" | "danger" | "warning";

export interface ConfirmPopupDetail {
  label: string;
  value: string;
  accent?: boolean;
}

export interface ConfirmPopupProps {
  visible: boolean;
  tone?: ConfirmPopupTone;
  badge?: string;
  title: string;
  message: string;
  details?: ConfirmPopupDetail[];
  confirmLabel?: string;
  cancelLabel?: string | null;
  loading?: boolean;
  icon?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmPopup({
  visible,
  tone = "primary",
  badge,
  title,
  message,
  details,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loading = false,
  icon,
  onConfirm,
  onCancel,
}: ConfirmPopupProps) {
  const { palette } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const openProgress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      openProgress.set(0);
      openProgress.set(
        withTiming(1, {
          duration: reducedMotion ? 0 : 180,
          easing: Easing.out(Easing.cubic),
        })
      );
    } else {
      openProgress.set(0);
    }
  }, [openProgress, reducedMotion, visible]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: openProgress.get(),
    transform: [
      {
        scale: 0.94 + openProgress.get() * 0.06,
      },
    ],
  }));

  const toneConfig = (() => {
    switch (tone) {
      case "danger":
        return {
          color: palette.error,
          bg: palette.errorContainer,
          border: palette.error,
          btnBg: palette.errorContainer,
          btnText: palette.onErrorContainer,
          btnBorder: palette.error,
          defaultIcon: <AlertTriangle size={20} color={palette.error} />,
        };
      case "warning":
        return {
          color: palette.error,
          bg: palette.errorContainer,
          border: palette.error,
          btnBg: palette.primaryContainer,
          btnText: palette.onPrimaryContainer,
          btnBorder: palette.primaryContainer,
          defaultIcon: <ShieldAlert size={20} color={palette.error} />,
        };
      case "secondary":
        return {
          color: palette.secondary,
          bg: palette.secondaryGlow,
          border: palette.secondary,
          btnBg: palette.secondaryContainer,
          btnText: palette.onSecondary,
          btnBorder: palette.secondaryContainer,
          defaultIcon: <CheckCircle2 size={20} color={palette.secondary} />,
        };
      case "primary":
      default:
        return {
          color: palette.primary,
          bg: palette.primaryGlow,
          border: palette.primary,
          btnBg: palette.primaryContainer,
          btnText: palette.onPrimaryContainer,
          btnBorder: palette.primaryContainer,
          defaultIcon: <Sparkles size={20} color={palette.primary} />,
        };
    }
  })();

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={() => {
        if (!loading) onCancel();
      }}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor:
              palette.mode === "dark"
                ? "rgba(4, 6, 14, 0.78)"
                : "rgba(12, 16, 32, 0.50)",
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          disabled={loading}
          onPress={onCancel}
          accessibilityLabel="Dismiss confirmation"
        />

        <Animated.View style={[styles.cardShell, cardAnimStyle]}>
          <GlassCard
            elevated
            waveAccent
            accentStripe
            accentColor={toneConfig.color}
            style={[
              styles.card,
              {
                backgroundColor: palette.glassBgElevated,
                borderColor: toneConfig.border,
              },
            ]}
          >
            <View style={styles.headerRow}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: toneConfig.bg,
                    borderColor: toneConfig.border,
                  },
                ]}
              >
                {icon ?? toneConfig.defaultIcon}
              </View>

              <View style={styles.headerTextCol}>
                {badge ? (
                  <View
                    style={[
                      styles.badgePill,
                      {
                        backgroundColor: toneConfig.bg,
                        borderColor: toneConfig.border,
                      },
                    ]}
                  >
                    <Text style={[styles.badgeText, { color: toneConfig.color }]}>
                      {badge}
                    </Text>
                  </View>
                ) : null}
                <Text style={[styles.title, { color: palette.onSurface }]}>
                  {title}
                </Text>
              </View>
            </View>

            <Text style={[styles.message, { color: palette.onSurfaceVariant }]}>
              {message}
            </Text>

            {details && details.length > 0 ? (
              <View
                style={[
                  styles.detailsBox,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.glassBorder,
                  },
                ]}
              >
                {details.map((row, idx) => (
                  <View
                    key={`${row.label}-${idx}`}
                    style={[
                      styles.detailRow,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: palette.glassBorder,
                        paddingTop: Spacing.sm,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.detailLabel, { color: palette.onSurfaceVariant }]}
                    >
                      {row.label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.detailValue,
                        { color: row.accent ? toneConfig.color : palette.onSurface },
                      ]}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.actionsRow}>
              {cancelLabel !== null ? (
                <PressableScale
                  haptic
                  disabled={loading}
                  onPress={onCancel}
                  style={[
                    styles.cancelBtn,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: palette.glassBorder,
                      opacity: loading ? 0.55 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.cancelBtnText, { color: palette.onSurface }]}>
                    {cancelLabel}
                  </Text>
                </PressableScale>
              ) : null}

              <PressableScale
                haptic
                disabled={loading}
                onPress={onConfirm}
                style={[
                  styles.confirmBtn,
                  cancelLabel === null && styles.confirmBtnFull,
                  {
                    backgroundColor: toneConfig.btnBg,
                    borderColor: toneConfig.btnBorder,
                    borderWidth: tone === "danger" ? 1 : 0,
                    opacity: loading ? 0.85 : 1,
                  },
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={toneConfig.btnText} />
                ) : (
                  <Text style={[styles.confirmBtnText, { color: toneConfig.btnText }]}>
                    {confirmLabel}
                  </Text>
                )}
              </PressableScale>
            </View>
          </GlassCard>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  cardShell: {
    width: "100%",
    maxWidth: 380,
  },
  card: {
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextCol: {
    flex: 1,
    gap: 4,
  },
  badgePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9,
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: FontFamily.soraBold,
    fontSize: 16,
  },
  message: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  detailsBox: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  detailLabel: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 12,
  },
  detailValue: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    flexShrink: 1,
    textAlign: "right",
  },
  actionsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: 2,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.md,
  },
  cancelBtnText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  confirmBtn: {
    flex: 1.25,
    height: 44,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.md,
  },
  confirmBtnFull: {
    flex: 1,
  },
  confirmBtnText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});
