import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  type RouteProp,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Phone,
  Undo2,
} from "lucide-react-native";
import { api } from "@/api/endpoints";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import {
  ConfirmPopup,
  type ConfirmPopupDetail,
  type ConfirmPopupTone,
} from "@/components/confirm-popup";
import { FeeCollectionCard } from "@/components/fee-collection-card";
import { GlassCard } from "@/components/glass-card";
import { MonthlyReturnsBreakdown } from "@/components/monthly-returns-breakdown";
import { PressableScale } from "@/components/pressable-scale";
import { DashboardSkeleton } from "@/components/skeleton";
import { ErrorState, OfflineBanner } from "@/components/state-views";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import type { RootStackParamList } from "@/navigation/types";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import type { PaymentDTO, PaymentType, SlotDTO } from "@/types/api";
import {
  formatCurrency,
  formatDate,
  getDaysLeftText,
  getExpectedFees,
  isReturnDatePassedOrToday,
} from "@/utils/finance";
import { haptics } from "@/utils/haptics";

interface PopupState {
  visible: boolean;
  tone: ConfirmPopupTone;
  badge?: string;
  title: string;
  message: string;
  details?: ConfirmPopupDetail[];
  confirmLabel: string;
  cancelLabel: string | null;
  onConfirm: () => void;
}

const INITIAL_POPUP_STATE: PopupState = {
  visible: false,
  tone: "primary",
  title: "",
  message: "",
  confirmLabel: "Confirm",
  cancelLabel: "Cancel",
  onConfirm: () => {},
};

export function SlotDetailsScreen() {
  const route = useRoute<RouteProp<RootStackParamList, "SlotDetails">>();
  const { id } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { palette } = useAppTheme();
  const { isTablet, contentMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const [popup, setPopup] = useState<PopupState>(INITIAL_POPUP_STATE);
  const investorNameRef = useRef("");

  const detailQuery = useQuery({
    queryKey: ["slot", id],
    queryFn: () => api.getSlot(id),
    enabled: Boolean(id),
  });

  const closePopup = useCallback(() => {
    setPopup((prev) => ({ ...prev, visible: false }));
  }, []);

  const openErrorPopup = useCallback(
    (title: string, message: string) => {
      setPopup({
        visible: true,
        tone: "danger",
        badge: "ERROR",
        title,
        message,
        confirmLabel: "Dismiss",
        cancelLabel: null,
        onConfirm: closePopup,
      });
    },
    [closePopup]
  );

  const toggleMutation = useMutation({
    mutationFn: () => api.toggleSlot(id),
    onSuccess: (updatedSlot) => {
      haptics.success();
      queryClient.setQueryData<{ slot: SlotDTO; payments: PaymentDTO[] }>(
        ["slot", id],
        (prev) => (prev ? { ...prev, slot: updatedSlot } : prev)
      );
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      void queryClient.invalidateQueries({ queryKey: ["slots-paginated"] });
    },
    onError: (err) => {
      haptics.error();
      openErrorPopup("Update Failed", err.message);
    },
  });

  const slot = detailQuery.data?.slot;
  const payments = detailQuery.data?.payments;
  investorNameRef.current = slot?.investorName ?? "";

  const tdsPayment = useMemo(
    () => payments?.find((p) => p.type === "TDS") ?? null,
    [payments]
  );
  const bookingPayment = useMemo(
    () => payments?.find((p) => p.type === "BOOKING") ?? null,
    [payments]
  );
  const isTdsPaid = tdsPayment !== null;

  const handleManualRefresh = useCallback(async () => {
    setIsManualRefreshing(true);
    try {
      await detailQuery.refetch();
    } finally {
      setIsManualRefreshing(false);
    }
  }, [detailQuery]);

  const handleToggleCompletion = () => {
    if (!slot || toggleMutation.isPending) return;
    if (slot.status !== "COMPLETED" && !isTdsPaid) {
      haptics.warning();
      setPopup({
        visible: true,
        tone: "warning",
        badge: "TDS REQUIRED",
        title: "TDS Payment Pending",
        message:
          "You cannot mark this investment as completed because the TDS payment is pending. Please mark TDS as paid first.",
        confirmLabel: "Understood",
        cancelLabel: null,
        onConfirm: closePopup,
      });
      return;
    }
    toggleMutation.mutate();
  };

  const handleRequestConfirmPaid = useCallback(
    (type: PaymentType, amount: number, onProceed: () => void) => {
      const isTds = type === "TDS";
      setPopup({
        visible: true,
        tone: isTds ? "primary" : "secondary",
        badge: isTds ? "TDS PAYMENT" : "BOOKING FEE",
        title: isTds ? "Confirm TDS Payment?" : "Confirm Booking Fee?",
        message: `Mark this ${isTds ? "TDS payment" : "Booking fee"} as collected today?`,
        details: [
          { label: "Investor", value: investorNameRef.current || "Slot Investor" },
          { label: "Amount", value: formatCurrency(amount), accent: true },
          { label: "Change", value: "Unpaid -> Paid" },
        ],
        confirmLabel: "Confirm Paid",
        cancelLabel: "Cancel",
        onConfirm: () => {
          closePopup();
          onProceed();
        },
      });
    },
    [closePopup]
  );

  const handleRequestConfirmUnpaid = useCallback(
    (type: PaymentType, payment: PaymentDTO, onProceed: () => void) => {
      const isTds = type === "TDS";
      setPopup({
        visible: true,
        tone: "danger",
        badge: isTds ? "REVERT TDS" : "REVERT BOOKING",
        title: isTds ? "Mark TDS Unpaid?" : "Mark Booking Unpaid?",
        message: `This will revert the ${isTds ? "TDS payment" : "Booking fee"} back to Unpaid and remove the payment record.`,
        details: [
          { label: "Investor", value: investorNameRef.current || "Slot Investor" },
          { label: "Amount", value: formatCurrency(payment.amount), accent: true },
          { label: "Paid On", value: formatDate(payment.paidAt) },
        ],
        confirmLabel: "Mark Unpaid",
        cancelLabel: "Cancel",
        onConfirm: () => {
          closePopup();
          onProceed();
        },
      });
    },
    [closePopup]
  );

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.centeredShell, { maxWidth: contentMaxWidth }]}>
          <View style={styles.header}>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => navigation.goBack()}
              style={[
                styles.backBtn,
                { backgroundColor: palette.glassBgElevated, borderColor: palette.glassBorder },
              ]}
            >
              <ArrowLeft size={20} color={palette.onSurface} />
            </Pressable>
            <View style={styles.headerTitleCol}>
              <Text style={[styles.headerTitle, { color: palette.onSurface }]}>
                Slot Details
              </Text>
              <Text style={[styles.headerSub, { color: palette.onSurfaceVariant }]}>
                Payments & yield ledger
              </Text>
            </View>
          </View>

        {detailQuery.isLoading && !slot ? (
          <View style={styles.body}>
            <DashboardSkeleton />
          </View>
        ) : detailQuery.error && !slot ? (
          <View style={styles.body}>
            <ErrorState
              message={detailQuery.error.message}
              onRetry={() => {
                void detailQuery.refetch();
              }}
            />
          </View>
        ) : slot ? (
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: insets.bottom + 40 },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isManualRefreshing}
                onRefresh={() => {
                  void handleManualRefresh();
                }}
                tintColor={palette.primary}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            <OfflineBanner />

            {(() => {
              const { expectedTds, expectedBooking, perSlotTds, perSlotBooking } =
                getExpectedFees(slot.type, slot.quantity);
              const qty = slot.quantity ?? 1;
              const profit = slot.netReturnAmount - slot.amount;
              const isFix = slot.type === "FIX";
              const isOverdue = slot.status === "OVERDUE";
              const isCompleted = slot.status === "COMPLETED";
              const dueOrPast = isReturnDatePassedOrToday(slot.returnDate);

              const statusColor = isOverdue
                ? palette.error
                : isCompleted
                  ? palette.onSurfaceVariant
                  : palette.primary;

              return (
                <>
                  <GlassCard elevated accentStripe accentColor={palette.primary}>
                    <View style={styles.profileTop}>
                      <View style={styles.profileLeft}>
                        <Text style={[styles.investorName, { color: palette.onSurface }]}>
                          {slot.investorName}
                        </Text>
                        <Pressable
                          onPress={() => {
                            Linking.openURL(`tel:${slot.mobileNo}`).catch(() => {});
                          }}
                          style={styles.callRow}
                        >
                          <Phone size={15} color={palette.primary} />
                          <Text style={[styles.phoneText, { color: palette.primary }]}>
                            {slot.mobileNo}
                          </Text>
                        </Pressable>
                        <View style={styles.qtyRow}>
                          <Layers size={14} color={palette.onSurfaceVariant} />
                          <Text style={[styles.qtyText, { color: palette.onSurfaceVariant }]}>
                            {qty} Slot{qty > 1 ? "s" : ""} Booked
                          </Text>
                        </View>
                      </View>

                      <View style={styles.badgesCol}>
                        <View
                          style={[
                            styles.pillBadge,
                            {
                              backgroundColor: isFix
                                ? palette.primaryGlow
                                : palette.secondaryGlow,
                              borderColor: isFix ? palette.primary : palette.secondary,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.pillText,
                              { color: isFix ? palette.primary : palette.secondary },
                            ]}
                          >
                            {isFix ? "FIX" : "NON-FIX"}
                          </Text>
                        </View>

                        <PressableScale
                          onPress={handleToggleCompletion}
                          disabled={toggleMutation.isPending}
                          style={[
                            styles.pillBadge,
                            {
                              backgroundColor: isOverdue
                                ? palette.errorContainer
                                : isCompleted
                                  ? palette.surfaceContainerHigh
                                  : palette.primaryGlow,
                              borderColor: statusColor,
                            },
                          ]}
                        >
                          {toggleMutation.isPending ? (
                            <ActivityIndicator size="small" color={statusColor} />
                          ) : (
                            <Text style={[styles.pillText, { color: statusColor }]}>
                              {slot.status}
                            </Text>
                          )}
                        </PressableScale>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.dateFooter,
                        {
                          backgroundColor: palette.inputBg,
                          borderColor: palette.glassBorder,
                        },
                      ]}
                    >
                      <View style={styles.dateLeft}>
                        <Calendar size={15} color={palette.outline} />
                        <Text style={[styles.dateText, { color: palette.onSurfaceVariant }]}>
                          {formatDate(slot.investmentDate)} – {formatDate(slot.returnDate)}
                        </Text>
                      </View>
                      <Text style={[styles.daysLeft, { color: statusColor }]}>
                        {getDaysLeftText(slot.returnDate, slot.status).toUpperCase()}
                      </Text>
                    </View>
                  </GlassCard>

                  {dueOrPast && slot.status !== "COMPLETED" && (
                    <GlassCard
                      style={[
                        styles.bannerCard,
                        {
                          backgroundColor: palette.primaryGlow,
                          borderColor: palette.primary,
                        },
                      ]}
                    >
                      <View style={styles.bannerTitleRow}>
                        <ClipboardCheck size={18} color={palette.primary} />
                        <Text style={[styles.bannerTitle, { color: palette.onSurface }]}>
                          Investment Due for Completion
                        </Text>
                      </View>
                      <Text style={[styles.bannerDesc, { color: palette.onSurfaceVariant }]}>
                        The return date has been reached or passed. Verify the payments and mark this investment as completed.
                      </Text>
                      <PressableScale
                        haptic
                        onPress={handleToggleCompletion}
                        disabled={toggleMutation.isPending}
                        style={[
                          styles.bannerBtn,
                          { backgroundColor: palette.primaryContainer },
                        ]}
                      >
                        {toggleMutation.isPending ? (
                          <ActivityIndicator color={palette.onPrimaryContainer} />
                        ) : (
                          <>
                            <CheckCircle2 size={16} color={palette.onPrimaryContainer} />
                            <Text style={[styles.bannerBtnText, { color: palette.onPrimaryContainer }]}>
                              Complete the Payment
                            </Text>
                          </>
                        )}
                      </PressableScale>
                    </GlassCard>
                  )}

                  {slot.status === "COMPLETED" && (
                    <GlassCard style={styles.bannerCard}>
                      <View style={styles.bannerTitleRow}>
                        <CheckCircle2 size={18} color={palette.primary} />
                        <Text style={[styles.bannerTitle, { color: palette.onSurface }]}>
                          Investment Completed
                        </Text>
                      </View>
                      <Text style={[styles.bannerDesc, { color: palette.onSurfaceVariant }]}>
                        This investment is marked as completed. You can revert it to active status at any time.
                      </Text>
                      <PressableScale
                        haptic
                        onPress={handleToggleCompletion}
                        disabled={toggleMutation.isPending}
                        style={[
                          styles.revertBtn,
                          { borderColor: palette.outlineVariant },
                        ]}
                      >
                        {toggleMutation.isPending ? (
                          <ActivityIndicator color={palette.onSurface} />
                        ) : (
                          <>
                            <Undo2 size={15} color={palette.onSurface} />
                            <Text style={[styles.revertBtnText, { color: palette.onSurface }]}>
                              Retrieve Payment
                            </Text>
                          </>
                        )}
                      </PressableScale>
                    </GlassCard>
                  )}

                  <View style={styles.invGrid}>
                    <GlassCard
                      elevated
                      style={[
                        styles.invFullCard,
                        isTablet && styles.invTabletThird,
                        {
                          backgroundColor: palette.heroSurface,
                          borderColor: palette.heroBorder,
                        },
                      ]}
                    >
                      <Text style={[styles.invLabel, { color: palette.heroMuted }]}>
                        TOTAL INVESTMENT
                      </Text>
                      <Text style={[styles.invHeroVal, { color: palette.heroText }]}>
                        {formatCurrency(slot.amount)}
                      </Text>
                    </GlassCard>

                    <GlassCard
                      elevated
                      style={[styles.invHalfCard, isTablet && styles.invTabletThird]}
                    >
                      <Text style={[styles.invLabel, { color: palette.onSurfaceVariant }]}>
                        EXP. RETURN
                      </Text>
                      <Text style={[styles.invVal, { color: palette.secondary }]}>
                        {formatCurrency(slot.netReturnAmount)}
                      </Text>
                    </GlassCard>

                    <GlassCard
                      elevated
                      accentStripe
                      accentColor={palette.primaryContainer}
                      style={[
                        styles.invHalfCard,
                        isTablet && styles.invTabletThird,
                        { borderColor: palette.primary },
                      ]}
                    >
                      <Text style={[styles.invLabel, { color: palette.primary }]}>
                        NET PROFIT
                      </Text>
                      <Text style={[styles.invVal, { color: palette.primary }]}>
                        {formatCurrency(profit)}
                      </Text>
                    </GlassCard>
                  </View>

                  <View style={styles.sectionHeader}>
                    <View style={[styles.sectionBar, { backgroundColor: palette.primary }]} />
                    <Text style={[styles.sectionTitle, { color: palette.onSurface }]}>
                      Fee Collection Status
                    </Text>
                  </View>

                  <View style={isTablet ? styles.tabletFeeRow : styles.feeStack}>
                    <FeeCollectionCard
                      slotId={slot.id}
                      investorName={slot.investorName}
                      type="TDS"
                      quantity={qty}
                      expectedAmount={expectedTds}
                      perSlotAmount={perSlotTds}
                      payment={tdsPayment}
                      isTabletTile={isTablet}
                      onRequestConfirmPaid={handleRequestConfirmPaid}
                      onRequestConfirmUnpaid={handleRequestConfirmUnpaid}
                      onError={openErrorPopup}
                    />
                    <FeeCollectionCard
                      slotId={slot.id}
                      investorName={slot.investorName}
                      type="BOOKING"
                      quantity={qty}
                      expectedAmount={expectedBooking}
                      perSlotAmount={perSlotBooking}
                      payment={bookingPayment}
                      isTabletTile={isTablet}
                      onRequestConfirmPaid={handleRequestConfirmPaid}
                      onRequestConfirmUnpaid={handleRequestConfirmUnpaid}
                      onError={openErrorPopup}
                    />
                  </View>

                  <MonthlyReturnsBreakdown
                    slotId={slot.id}
                    amount={slot.amount}
                    returnAmount={slot.netReturnAmount}
                    investmentDate={slot.investmentDate}
                    returnDate={slot.returnDate}
                  />
                </>
              );
            })()}
          </ScrollView>
        ) : null}
        </View>

        <ConfirmPopup
          visible={popup.visible}
          tone={popup.tone}
          badge={popup.badge}
          title={popup.title}
          message={popup.message}
          details={popup.details}
          confirmLabel={popup.confirmLabel}
          cancelLabel={popup.cancelLabel}
          onConfirm={popup.onConfirm}
          onCancel={closePopup}
        />
      </SafeAreaView>
    </AtmosphericBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centeredShell: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  headerTitleCol: { flex: 1 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontFamily: FontFamily.soraBold, fontSize: 17 },
  headerSub: { fontFamily: FontFamily.dmMedium, fontSize: 11 },
  body: { padding: Spacing.lg },
  scroll: { padding: Spacing.lg, gap: Spacing.lg },
  profileTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: Spacing.md },
  profileLeft: { flex: 1, gap: 6 },
  investorName: { fontFamily: FontFamily.soraSemiBold, fontSize: 19 },
  callRow: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  phoneText: { fontFamily: FontFamily.dmBold, fontSize: 13 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  qtyText: { fontFamily: FontFamily.dmMedium, fontSize: 12 },
  badgesCol: { alignItems: "flex-end", gap: Spacing.sm },
  pillBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full, borderWidth: 1 },
  pillText: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.8 },
  dateFooter: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.sm,
  },
  dateLeft: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  dateText: { fontFamily: FontFamily.dmRegular, fontSize: 12 },
  daysLeft: { fontFamily: FontFamily.dmBold, fontSize: 10, letterSpacing: 0.5 },
  bannerCard: { gap: Spacing.md },
  bannerTitleRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  bannerTitle: { fontFamily: FontFamily.soraSemiBold, fontSize: 14 },
  bannerDesc: { fontFamily: FontFamily.dmRegular, fontSize: 12, lineHeight: 18 },
  bannerBtn: {
    height: 46,
    borderRadius: Radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  bannerBtnText: { fontFamily: FontFamily.dmBold, fontSize: 12, textTransform: "uppercase", letterSpacing: 0.7 },
  revertBtn: {
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  revertBtnText: { fontFamily: FontFamily.dmBold, fontSize: 12, textTransform: "uppercase", letterSpacing: 0.7 },
  invGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: Spacing.md },
  invFullCard: { width: "100%", gap: 4 },
  invHalfCard: { width: "48%", gap: 4 },
  invTabletThird: { width: "31.8%" },
  feeStack: { gap: Spacing.lg },
  tabletFeeRow: { flexDirection: "row", gap: Spacing.md, alignItems: "stretch" },
  invLabel: { fontFamily: FontFamily.dmBold, fontSize: 10, letterSpacing: 0.8 },
  invHeroVal: { fontFamily: FontFamily.soraBold, fontSize: 24 },
  invVal: { fontFamily: FontFamily.soraBold, fontSize: 17 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: Spacing.xs },
  sectionBar: { width: 4, height: 18, borderRadius: 2 },
  sectionTitle: { fontFamily: FontFamily.soraBold, fontSize: 15 },
});
