import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FlashList } from "@shopify/flash-list";
import { AlertTriangle, ArrowLeft, Edit3, Search, Trash2, X } from "lucide-react-native";
import { api } from "@/api/endpoints";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { GlassCard } from "@/components/glass-card";
import { PressableScale } from "@/components/pressable-scale";
import { SlotListSkeleton } from "@/components/skeleton";
import { EmptyState, ErrorState, OfflineBanner } from "@/components/state-views";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import type { RootStackParamList } from "@/navigation/types";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import type { SlotDTO } from "@/types/api";
import { formatCurrency, formatDate } from "@/utils/finance";
import { haptics } from "@/utils/haptics";

export function ManageSlotsScreen() {
  const { palette } = useAppTheme();
  const { isTablet, contentMaxWidth, numSlotColumns } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [slotToDelete, setSlotToDelete] = useState<SlotDTO | null>(null);

  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: api.getAnalytics,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteSlot(id),
    onSuccess: () => {
      haptics.success();
      setSlotToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      void queryClient.invalidateQueries({ queryKey: ["slots-paginated"] });
      void queryClient.invalidateQueries({ queryKey: ["all-payments"] });
    },
    onError: () => {
      haptics.error();
    },
  });

  const slots = useMemo(() => analyticsQuery.data?.slots ?? [], [analyticsQuery.data]);

  const filteredSlots = useMemo(() => {
    const s = search.toLowerCase().trim();
    if (!s) return slots;
    return slots.filter(
      (slot) =>
        slot.investorName.toLowerCase().includes(s) || slot.mobileNo.includes(s)
    );
  }, [search, slots]);

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.centeredShell, { maxWidth: contentMaxWidth }]}>
        <View style={styles.header}>
          <Pressable
            hitSlop={10}
            onPress={() => navigation.goBack()}
            style={[
              styles.backBtn,
              { backgroundColor: palette.glassBgElevated, borderColor: palette.glassBorder },
            ]}
          >
            <ArrowLeft size={20} color={palette.onSurface} />
          </Pressable>
          <View>
            <Text style={[styles.headerTitle, { color: palette.onSurface }]}>
              Manage Slots
            </Text>
            <Text style={[styles.headerSub, { color: palette.onSurfaceVariant }]}>
              Search, update, or remove entries
            </Text>
          </View>
        </View>

        <View style={styles.controls}>
          <OfflineBanner />
          <GlassCard style={styles.searchCard}>
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: palette.inputBg, borderColor: palette.inputBorder },
              ]}
            >
              <Search size={18} color={palette.outline} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search by name or mobile no..."
                placeholderTextColor={palette.outline}
                style={[styles.searchInput, { color: palette.onSurface }]}
              />
              {search.length > 0 && (
                <Pressable hitSlop={8} onPress={() => setSearch("")}>
                  <X size={16} color={palette.outline} />
                </Pressable>
              )}
            </View>
          </GlassCard>

          <View style={styles.countRow}>
            <View style={[styles.countBar, { backgroundColor: palette.primary }]} />
            <Text style={[styles.countText, { color: palette.onSurface }]}>
              Search Results ({filteredSlots.length})
            </Text>
          </View>
        </View>

        {analyticsQuery.isLoading && slots.length === 0 ? (
          <View style={styles.pad}>
            <SlotListSkeleton />
          </View>
        ) : analyticsQuery.error && slots.length === 0 ? (
          <View style={styles.pad}>
            <ErrorState
              message={analyticsQuery.error.message}
              onRetry={() => {
                void analyticsQuery.refetch();
              }}
            />
          </View>
        ) : (
          <FlashList
            key={`manage-cols-${numSlotColumns}`}
            numColumns={numSlotColumns}
            data={filteredSlots}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            keyExtractor={(item: SlotDTO) => item.id}
            renderItem={({ item: slot, index }: { item: SlotDTO; index: number }) => {
              const isOverdue = slot.status === "OVERDUE";
              const isCompleted = slot.status === "COMPLETED";
              const statusColor = isOverdue
                ? palette.error
                : isCompleted
                  ? palette.onSurfaceVariant
                  : palette.primary;

              return (
                <View
                  style={
                    isTablet
                      ? index % 2 === 0
                        ? styles.gridLeftCell
                        : styles.gridRightCell
                      : undefined
                  }
                >
                <GlassCard style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View>
                      <Text style={[styles.itemName, { color: palette.onSurface }]}>
                        {slot.investorName}
                      </Text>
                      <Text style={[styles.itemPhone, { color: palette.onSurfaceVariant }]}>
                        {slot.mobileNo}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          borderColor: statusColor,
                          backgroundColor: isOverdue
                            ? palette.errorContainer
                            : isCompleted
                              ? palette.surfaceContainerHigh
                              : palette.primaryGlow,
                        },
                      ]}
                    >
                      <Text style={[styles.statusText, { color: statusColor }]}>
                        {slot.status}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.itemMid, { borderBottomColor: palette.glassBorder }]}>
                    <Text style={[styles.itemMeta, { color: palette.onSurfaceVariant }]}>
                      {formatCurrency(slot.amount)} → {formatCurrency(slot.returnAmount)}
                    </Text>
                    <Text style={[styles.itemMeta, { color: palette.onSurfaceVariant }]}>
                      {formatDate(slot.investmentDate)}
                    </Text>
                  </View>

                  <View style={styles.actionsRow}>
                    <PressableScale
                      onPress={() => navigation.navigate("EditSlot", { id: slot.id })}
                      style={[styles.editAction, { borderColor: palette.primary }]}
                    >
                      <Edit3 size={14} color={palette.primary} />
                      <Text style={[styles.actionTxt, { color: palette.primary }]}>Edit</Text>
                    </PressableScale>
                    <PressableScale
                      onPress={() => setSlotToDelete(slot)}
                      style={[
                        styles.delAction,
                        {
                          backgroundColor: palette.errorContainer,
                          borderColor: palette.error,
                        },
                      ]}
                    >
                      <Trash2 size={14} color={palette.error} />
                      <Text style={[styles.actionTxt, { color: palette.error }]}>Delete</Text>
                    </PressableScale>
                  </View>
                </GlassCard>
                </View>
              );
            }}
            ListEmptyComponent={
              <EmptyState title="No slots found" description="Try another search query." />
            }
            contentContainerStyle={{
              paddingHorizontal: Spacing.lg,
              paddingBottom: insets.bottom + 40,
            }}
            refreshControl={
              <RefreshControl
                refreshing={analyticsQuery.isRefetching}
                onRefresh={() => {
                  void analyticsQuery.refetch();
                }}
                tintColor={palette.primary}
              />
            }
          />
        )}
        </View>

        <Modal
          visible={Boolean(slotToDelete)}
          transparent
          animationType="fade"
          onRequestClose={() => setSlotToDelete(null)}
        >
          <View style={styles.modalBackdrop}>
            <GlassCard elevated style={[styles.modalCard, { borderColor: palette.error }]}>
              <View style={styles.modalHead}>
                <AlertTriangle size={20} color={palette.error} />
                <Text style={[styles.modalTitle, { color: palette.error }]}>
                  Delete Investment Slot?
                </Text>
              </View>
              <Text style={[styles.modalDesc, { color: palette.onSurfaceVariant }]}>
                You are about to delete{" "}
                <Text style={{ fontFamily: FontFamily.dmBold, color: palette.onSurface }}>
                  {slotToDelete?.investorName}
                </Text>
                &apos;s slot. This action is permanent and cannot be undone. All recorded payments associated with this slot will be permanently deleted.
              </Text>

              <View style={styles.modalActions}>
                <PressableScale
                  onPress={() => setSlotToDelete(null)}
                  disabled={deleteMutation.isPending}
                  style={[styles.mCancel, { borderColor: palette.outlineVariant }]}
                >
                  <Text style={[styles.mCancelTxt, { color: palette.onSurface }]}>Cancel</Text>
                </PressableScale>
                <PressableScale
                  onPress={() => slotToDelete && deleteMutation.mutate(slotToDelete.id)}
                  disabled={deleteMutation.isPending}
                  style={[styles.mDelete, { backgroundColor: palette.error }]}
                >
                  {deleteMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.mDeleteTxt}>Delete Permanently</Text>
                  )}
                </PressableScale>
              </View>
            </GlassCard>
          </View>
        </Modal>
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
  gridLeftCell: { paddingRight: Spacing.sm },
  gridRightCell: { paddingLeft: Spacing.sm },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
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
  controls: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, gap: Spacing.md, marginBottom: Spacing.sm },
  searchCard: { padding: Spacing.md },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: { flex: 1, fontFamily: FontFamily.dmRegular, fontSize: 14, paddingVertical: 0 },
  countRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  countBar: { width: 4, height: 18, borderRadius: 2 },
  countText: { fontFamily: FontFamily.soraSemiBold, fontSize: 14 },
  pad: { padding: Spacing.lg },
  itemCard: { marginBottom: Spacing.md, gap: Spacing.md },
  itemTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  itemName: { fontFamily: FontFamily.soraSemiBold, fontSize: 15 },
  itemPhone: { fontFamily: FontFamily.dmRegular, fontSize: 12, marginTop: 2 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, borderWidth: 1 },
  statusText: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.6 },
  itemMid: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
  },
  itemMeta: { fontFamily: FontFamily.dmMedium, fontSize: 12 },
  actionsRow: { flexDirection: "row", justifyContent: "flex-end", gap: Spacing.sm },
  editAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  delAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  actionTxt: { fontFamily: FontFamily.dmBold, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  modalCard: { width: "100%", maxWidth: 360, gap: Spacing.md },
  modalHead: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  modalTitle: { fontFamily: FontFamily.soraBold, fontSize: 16 },
  modalDesc: { fontFamily: FontFamily.dmRegular, fontSize: 13, lineHeight: 19 },
  modalActions: { flexDirection: "row", gap: Spacing.md, marginTop: Spacing.xs },
  mCancel: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mCancelTxt: { fontFamily: FontFamily.dmBold, fontSize: 11, textTransform: "uppercase" },
  mDelete: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  mDeleteTxt: { fontFamily: FontFamily.dmBold, fontSize: 11, color: "#FFFFFF", textTransform: "uppercase" },
});
