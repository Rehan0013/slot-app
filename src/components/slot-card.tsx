import React from "react";
import { Linking, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { ArrowRight, Calendar, Lock, Phone, TrendingUp } from "lucide-react-native";
import { useAppTheme } from "@/providers/theme-provider";
import type { PaymentDTO, SlotDTO } from "@/types/api";
import {
  formatCurrency,
  formatDate,
  getExpectedFees,
  getSlotPaymentSummary,
} from "@/utils/finance";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { GlassCard } from "./glass-card";
import { PressableScale } from "./pressable-scale";

interface SlotCardProps {
  slot: SlotDTO;
  payments: PaymentDTO[];
  onPress: () => void;
  masked?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const SlotCard = React.memo(function SlotCard({
  slot,
  payments,
  onPress,
  masked = false,
  style,
}: SlotCardProps) {
  const { palette, isDark } = useAppTheme();

  const { tds, booking } = getSlotPaymentSummary(slot.id, payments);
  const { expectedTds, expectedBooking } = getExpectedFees(slot.type, slot.quantity);
  const isTdsPaid = tds > 0 || slot.tdsPaid > 0;
  const isBookingPaid = booking > 0;

  const isOverdue = slot.status === "OVERDUE";
  const isCompleted = slot.status === "COMPLETED";
  const isFix = slot.type === "FIX";

  const statusColor = isOverdue
    ? palette.error
    : isCompleted
      ? palette.onSurfaceVariant
      : palette.primary;

  const statusBg = isOverdue
    ? palette.errorContainer
    : isCompleted
      ? palette.surfaceContainerHigh
      : palette.primaryGlow;

  const profitRatio =
    slot.amount > 0
      ? Math.min(100, Math.max(18, ((slot.netReturnAmount - slot.amount) / slot.amount) * 180))
      : 35;

  return (
    <PressableScale onPress={onPress} haptic accessibilityRole="button" style={style}>
      <GlassCard elevated noPadding style={styles.card}>
        <View style={styles.body}>
          <View style={styles.headerRow}>
            <View
              style={[
                styles.typeIconCircle,
                {
                  backgroundColor: isFix ? palette.iconSurfaceBg : palette.secondaryGlow,
                  borderColor: isFix ? palette.iconSurfaceBorder : palette.secondary,
                },
              ]}
            >
              {isFix ? (
                <Lock size={17} color={palette.primary} />
              ) : (
                <TrendingUp size={17} color={palette.secondary} />
              )}
            </View>

            <View style={styles.nameBlock}>
              <Text style={[styles.name, { color: palette.onSurface }]} numberOfLines={1}>
                {slot.investorName}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation?.();
                  Linking.openURL(`tel:${slot.mobileNo}`).catch(() => {});
                }}
                style={styles.phoneRow}
              >
                <Phone size={11} color={palette.onSurfaceVariant} />
                <Text style={[styles.phone, { color: palette.onSurfaceVariant }]}>
                  {slot.mobileNo}
                </Text>
              </Pressable>
            </View>

            <View style={styles.badgesRight}>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: statusBg,
                    borderColor: isOverdue ? palette.error : "transparent",
                  },
                ]}
              >
                {!isCompleted && !isOverdue && (
                  <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                )}
                <Text style={[styles.statusText, { color: statusColor }]}>{slot.status}</Text>
              </View>
            </View>
          </View>

          <View
            style={[
              styles.amountsBox,
              {
                backgroundColor: isDark ? palette.inputBg : palette.surfaceContainerLow,
                borderColor: palette.glassBorder,
              },
            ]}
          >
            <View style={styles.amountCol}>
              <Text style={[styles.amountLabel, { color: palette.onSurfaceVariant }]}>
                INVESTED · {isFix ? "FIX" : "NON-FIX"}
              </Text>
              <Text style={[styles.amountValue, { color: palette.onSurface }]}>
                {masked ? "••••••" : formatCurrency(slot.amount)}
              </Text>
            </View>

            <View style={[styles.arrowCircle, { backgroundColor: palette.primaryGlow }]}>
              <ArrowRight size={14} color={palette.primary} />
            </View>

            <View style={[styles.amountCol, styles.amountRight]}>
              <Text style={[styles.amountLabel, { color: palette.onSurfaceVariant }]}>
                EST. RETURN
              </Text>
              <Text style={[styles.amountValue, { color: palette.primary }]}>
                {masked ? "••••••" : formatCurrency(slot.netReturnAmount)}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.dateRow}>
              <Calendar size={13} color={palette.onSurfaceVariant} />
              <Text style={[styles.dateText, { color: palette.onSurfaceVariant }]}>
                {formatDate(slot.investmentDate)} – {formatDate(slot.returnDate)}
              </Text>
            </View>
            <View
              style={[
                styles.miniBarTrack,
                { backgroundColor: palette.surfaceContainerHigh },
              ]}
            >
              <View
                style={[
                  styles.miniBarFill,
                  {
                    width: `${profitRatio}%`,
                    backgroundColor: isOverdue
                      ? palette.error
                      : isFix
                        ? palette.primaryContainer
                        : palette.secondaryContainer,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: isDark ? "rgba(0,0,0,0.28)" : palette.surfaceContainerLow,
              borderTopColor: palette.glassBorder,
            },
          ]}
        >
          <View
            style={[
              styles.feeChip,
              {
                backgroundColor: isTdsPaid ? palette.primaryGlow : palette.errorContainer,
              },
            ]}
          >
            <Text
              style={[
                styles.footerText,
                { color: isTdsPaid ? palette.primary : palette.error },
              ]}
            >
              TDS {isTdsPaid ? "PAID" : "DUE"} · {formatCurrency(expectedTds)}
            </Text>
          </View>

          <View
            style={[
              styles.feeChip,
              {
                backgroundColor: isBookingPaid ? palette.secondaryGlow : palette.errorContainer,
              },
            ]}
          >
            <Text
              style={[
                styles.footerText,
                { color: isBookingPaid ? palette.secondary : palette.error },
              ]}
            >
              BOOKING {isBookingPaid ? "PAID" : "DUE"} · {formatCurrency(expectedBooking)}
            </Text>
          </View>
        </View>
      </GlassCard>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: {
    marginBottom: Spacing.md + 2,
  },
  body: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  typeIconCircle: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  nameBlock: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: FontFamily.soraSemiBold,
    fontSize: 15.5,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
  },
  phone: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 12,
  },
  badgesRight: {
    alignItems: "flex-end",
  },
  amountsBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  amountCol: {
    flex: 1,
  },
  amountRight: {
    alignItems: "flex-end",
  },
  arrowCircle: {
    width: 26,
    height: 26,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: Spacing.sm,
  },
  amountLabel: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9,
    letterSpacing: 0.7,
    opacity: 0.8,
  },
  amountValue: {
    fontFamily: FontFamily.soraBold,
    fontSize: 15,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.md,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  dateText: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 11.5,
  },
  miniBarTrack: {
    width: 56,
    height: 5,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  miniBarFill: {
    height: "100%",
    borderRadius: Radius.full,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: Spacing.sm,
  },
  feeChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  footerText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9.5,
    letterSpacing: 0.4,
    fontVariant: ["tabular-nums"],
  },
});
