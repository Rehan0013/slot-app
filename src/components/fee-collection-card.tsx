import React, { memo } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, Receipt, Ticket, Undo2 } from "lucide-react-native";
import { api } from "@/api/endpoints";
import { GlassCard } from "@/components/glass-card";
import { PressableScale } from "@/components/pressable-scale";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import type { PaymentDTO, PaymentType, SlotDTO } from "@/types/api";
import { formatCurrency, formatDate } from "@/utils/finance";
import { haptics } from "@/utils/haptics";

export interface FeeCollectionCardProps {
  slotId: string;
  investorName: string;
  type: PaymentType;
  quantity: number;
  expectedAmount: number;
  perSlotAmount: number;
  payment: PaymentDTO | null;
  isTabletTile?: boolean;
  onRequestConfirmPaid: (
    type: PaymentType,
    amount: number,
    onProceed: () => void
  ) => void;
  onRequestConfirmUnpaid: (
    type: PaymentType,
    payment: PaymentDTO,
    onProceed: () => void
  ) => void;
  onError: (title: string, message: string) => void;
}

function FeeCollectionCardInner({
  slotId,
  type,
  quantity,
  expectedAmount,
  perSlotAmount,
  payment,
  isTabletTile = false,
  onRequestConfirmPaid,
  onRequestConfirmUnpaid,
  onError,
}: FeeCollectionCardProps) {
  const queryClient = useQueryClient();
  const { palette } = useAppTheme();

  const isTds = type === "TDS";
  const accentColor = isTds ? palette.primary : palette.secondary;
  const accentGlow = isTds ? palette.primaryGlow : palette.secondaryGlow;
  const accentContainer = isTds ? palette.primaryContainer : palette.secondaryContainer;
  const accentOnContainer = isTds ? palette.onPrimaryContainer : palette.onSecondary;

  const syncOtherQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ["analytics"] });
    void queryClient.invalidateQueries({ queryKey: ["slots-paginated"] });
    void queryClient.invalidateQueries({ queryKey: ["all-payments"] });
  };

  // Each card owns its own mutations so toggling one fee never drives the sibling card's spinner.
  const addMutation = useMutation({
    mutationFn: () =>
      api.addSlotPayment(slotId, {
        type,
        amount: expectedAmount,
        paidAt: new Date().toISOString(),
        note: "Marked Paid",
      }),
    onSuccess: (created) => {
      haptics.success();
      queryClient.setQueryData<{ slot: SlotDTO; payments: PaymentDTO[] }>(
        ["slot", slotId],
        (prev) => {
          if (!prev) return prev;
          const exists = prev.payments.some((p) => p.id === created.id);
          return {
            ...prev,
            payments: exists ? prev.payments : [...prev.payments, created],
          };
        }
      );
      syncOtherQueries();
    },
    onError: (err) => {
      haptics.error();
      onError("Payment Error", err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (paymentId: string) => api.deletePayment(paymentId),
    onSuccess: (res) => {
      haptics.impactMedium();
      queryClient.setQueryData<{ slot: SlotDTO; payments: PaymentDTO[] }>(
        ["slot", slotId],
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            payments: prev.payments.filter((p) => p.id !== res.deletedId),
          };
        }
      );
      syncOtherQueries();
    },
    onError: (err) => {
      haptics.error();
      onError("Revert Error", err.message);
    },
  });

  const isPaid = payment !== null;
  const isBusy = addMutation.isPending || deleteMutation.isPending;

  return (
    <GlassCard style={[styles.feeCard, isTabletTile && styles.tabletFeeCol]}>
      <View style={styles.feeTop}>
        <View style={styles.feeLeft}>
          <View
            style={[
              styles.feeIcon,
              {
                backgroundColor: isPaid ? accentGlow : palette.surfaceContainerHigh,
                borderColor: isPaid ? accentColor : palette.glassBorder,
              },
            ]}
          >
            {isPaid ? (
              <CheckCircle2 size={20} color={accentColor} />
            ) : isTds ? (
              <Receipt size={20} color={palette.onSurfaceVariant} />
            ) : (
              <Ticket size={20} color={palette.onSurfaceVariant} />
            )}
          </View>
          <View>
            <Text style={[styles.feeTitle, { color: palette.onSurface }]}>
              {isTds ? "TDS Payment" : "Booking Fee"}
            </Text>
            <Text style={[styles.feeSub, { color: palette.onSurfaceVariant }]}>
              {quantity > 1
                ? `${formatCurrency(perSlotAmount)} × ${quantity} = ${formatCurrency(expectedAmount)}`
                : `Expected: ${formatCurrency(expectedAmount)}`}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.pillBadge,
            {
              backgroundColor: isPaid ? accentGlow : palette.errorContainer,
              borderColor: isPaid ? accentColor : palette.error,
            },
          ]}
        >
          <Text
            style={[
              styles.pillText,
              { color: isPaid ? accentColor : palette.error },
            ]}
          >
            {isPaid ? "PAID" : "UNPAID"}
          </Text>
        </View>
      </View>

      {isPaid && payment ? (
        <View
          style={[
            styles.paidRow,
            {
              backgroundColor: palette.inputBg,
              borderColor: palette.glassBorder,
            },
          ]}
        >
          <View>
            <Text style={[styles.paidLabel, { color: palette.onSurfaceVariant }]}>
              Received on:
            </Text>
            <Text style={[styles.paidDate, { color: palette.onSurface }]}>
              {formatDate(payment.paidAt)}
            </Text>
          </View>
          <PressableScale
            haptic
            disabled={isBusy}
            onPress={() =>
              onRequestConfirmUnpaid(type, payment, () => {
                deleteMutation.mutate(payment.id);
              })
            }
            style={[
              styles.unpaidBtn,
              {
                borderColor: palette.error,
                opacity: isBusy ? 0.72 : 1,
              },
            ]}
          >
            {deleteMutation.isPending ? (
              <ActivityIndicator size="small" color={palette.error} />
            ) : (
              <>
                <Undo2 size={14} color={palette.error} />
                <Text style={[styles.unpaidBtnText, { color: palette.error }]}>
                  Mark Unpaid
                </Text>
              </>
            )}
          </PressableScale>
        </View>
      ) : (
        <PressableScale
          haptic
          disabled={isBusy}
          onPress={() =>
            onRequestConfirmPaid(type, expectedAmount, () => {
              addMutation.mutate();
            })
          }
          style={[
            styles.payBtn,
            {
              backgroundColor: accentContainer,
              opacity: isBusy ? 0.8 : 1,
            },
          ]}
        >
          {addMutation.isPending ? (
            <ActivityIndicator color={accentOnContainer} />
          ) : (
            <>
              <Check size={16} color={accentOnContainer} />
              <Text style={[styles.payBtnText, { color: accentOnContainer }]}>
                {isTds ? "Mark TDS as Paid" : "Mark Booking as Paid"} (
                {formatCurrency(expectedAmount)})
              </Text>
            </>
          )}
        </PressableScale>
      )}
    </GlassCard>
  );
}

export const FeeCollectionCard = memo(
  FeeCollectionCardInner,
  (prev, next) =>
    prev.slotId === next.slotId &&
    prev.investorName === next.investorName &&
    prev.type === next.type &&
    prev.quantity === next.quantity &&
    prev.expectedAmount === next.expectedAmount &&
    prev.perSlotAmount === next.perSlotAmount &&
    prev.isTabletTile === next.isTabletTile &&
    prev.payment?.id === next.payment?.id &&
    prev.payment?.paidAt === next.payment?.paidAt &&
    prev.payment?.amount === next.payment?.amount
);

const styles = StyleSheet.create({
  feeCard: { gap: Spacing.md },
  tabletFeeCol: { flex: 1 },
  feeTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  feeLeft: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  feeIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  feeTitle: { fontFamily: FontFamily.soraBold, fontSize: 14 },
  feeSub: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 0.5,
    marginTop: 2,
  },
  pillBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  pillText: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.8 },
  paidRow: {
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.sm,
  },
  paidLabel: { fontFamily: FontFamily.dmRegular, fontSize: 11 },
  paidDate: { fontFamily: FontFamily.dmBold, fontSize: 13, marginTop: 2 },
  unpaidBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minWidth: 112,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  unpaidBtnText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  payBtn: {
    height: 46,
    borderRadius: Radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  payBtnText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
});
