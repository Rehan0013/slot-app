import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { FlashList } from "@shopify/flash-list";
import { History, Plus, Search, X } from "lucide-react-native";
import { api } from "@/api/endpoints";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { PressableScale } from "@/components/pressable-scale";
import { SlotListSkeleton } from "@/components/skeleton";
import { SlotCard } from "@/components/slot-card";
import { EmptyState, ErrorState, OfflineBanner } from "@/components/state-views";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import type { RootStackParamList } from "@/navigation/types";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import type { SlotDTO, SlotStatus, SlotType } from "@/types/api";
import { haptics } from "@/utils/haptics";

const FILTER_TABS = ["All", "Fix", "Non-Fix", "Active", "Completed", "Overdue"] as const;
type FilterTab = (typeof FILTER_TABS)[number];

export function ActivityScreen() {
  const { palette } = useAppTheme();
  const { isTablet, contentMaxWidth, numSlotColumns } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [activeTab, setActiveTab] = useState<FilterTab>("All");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 260);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filterParams = useMemo(() => {
    let type: SlotType | undefined;
    let status: SlotStatus | undefined;
    if (activeTab === "Fix") type = "FIX";
    else if (activeTab === "Non-Fix") type = "NON_FIX";
    else if (activeTab === "Active") status = "ACTIVE";
    else if (activeTab === "Completed") status = "COMPLETED";
    else if (activeTab === "Overdue") status = "OVERDUE";
    return { type, status, search: debouncedSearch || undefined };
  }, [activeTab, debouncedSearch]);

  const slotsQuery = useInfiniteQuery({
    queryKey: ["slots-paginated", filterParams],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.listSlots({
        page: pageParam,
        limit: 20,
        ...filterParams,
      }),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination;
      return page < totalPages ? page + 1 : undefined;
    },
  });

  const paymentsQuery = useQuery({
    queryKey: ["all-payments"],
    queryFn: api.listAllPayments,
  });

  const slots = useMemo(() => {
    const raw = slotsQuery.data?.pages.flatMap((p) => p.items) ?? [];
    return [...raw].sort(
      (a, b) =>
        new Date(b.investmentDate).getTime() - new Date(a.investmentDate).getTime()
    );
  }, [slotsQuery.data]);

  const totalCount = slotsQuery.data?.pages[0]?.pagination.total ?? slots.length;
  const payments = useMemo(() => paymentsQuery.data ?? [], [paymentsQuery.data]);

  const handleRefresh = () => {
    void slotsQuery.refetch();
    void paymentsQuery.refetch();
  };

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.centeredShell, { maxWidth: contentMaxWidth }]}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIcon,
                  {
                    backgroundColor: palette.iconSurfaceBg,
                    borderColor: palette.iconSurfaceBorder,
                  },
                ]}
              >
                <History size={18} color={palette.primary} />
              </View>
              <View>
                <Text style={[styles.headerTitle, { color: palette.onSurface }]}>
                  All Investments
                </Text>
                <Text style={[styles.headerSub, { color: palette.onSurfaceVariant }]}>
                  {totalCount} slots tracked
                </Text>
              </View>
            </View>

            <PressableScale
              haptic
              accessibilityRole="button"
              accessibilityLabel="Add new slot"
              onPress={() => navigation.navigate("NewSlot")}
              style={[
                styles.addBtn,
                { backgroundColor: palette.primaryContainer },
              ]}
            >
              <Plus size={18} color={palette.onPrimaryContainer} />
            </PressableScale>
          </View>

          <View style={styles.controls}>
            <OfflineBanner />

            <View
              style={[
                styles.searchWrap,
                {
                  backgroundColor: palette.glassBgElevated,
                  borderColor: palette.glassBorder,
                },
              ]}
            >
              <Search size={18} color={palette.outline} />
              <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Search investor by name or phone..."
                placeholderTextColor={palette.outline}
                style={[styles.searchInput, { color: palette.onSurface }]}
                returnKeyType="search"
              />
              {searchInput.length > 0 && (
                <Pressable hitSlop={8} onPress={() => setSearchInput("")}>
                  <X size={16} color={palette.outline} />
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {FILTER_TABS.map((tab) => {
                const selected = activeTab === tab;
                return (
                  <Pressable
                    key={tab}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      haptics.selection();
                      setActiveTab(tab);
                    }}
                    style={({ pressed }) => [
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? palette.primaryContainer
                          : palette.glassBgElevated,
                        borderColor: selected
                          ? palette.primaryContainer
                          : palette.glassBorder,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: selected
                            ? palette.onPrimaryContainer
                            : palette.onSurfaceVariant,
                        },
                      ]}
                    >
                      {tab}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {slotsQuery.isLoading && slots.length === 0 ? (
            <View style={styles.listPad}>
              <SlotListSkeleton />
            </View>
          ) : slotsQuery.error && slots.length === 0 ? (
            <View style={styles.listPad}>
              <ErrorState message={slotsQuery.error.message} onRetry={handleRefresh} />
            </View>
          ) : (
            <FlashList
              key={`activity-cols-${numSlotColumns}`}
              numColumns={numSlotColumns}
              data={slots}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              keyExtractor={(item: SlotDTO) => item.id}
              renderItem={({ item, index }: { item: SlotDTO; index: number }) => (
                <SlotCard
                  slot={item}
                  payments={payments}
                  onPress={() => navigation.navigate("SlotDetails", { id: item.id })}
                  style={
                    isTablet
                      ? index % 2 === 0
                        ? styles.gridLeftCell
                        : styles.gridRightCell
                      : undefined
                  }
                />
              )}
              onEndReached={() => {
                if (slotsQuery.hasNextPage && !slotsQuery.isFetchingNextPage) {
                  void slotsQuery.fetchNextPage();
                }
              }}
              onEndReachedThreshold={0.4}
              ListFooterComponent={
                slotsQuery.isFetchingNextPage ? (
                  <View style={styles.footerLoader}>
                    <ActivityIndicator color={palette.primary} />
                  </View>
                ) : null
              }
              ListEmptyComponent={
                <EmptyState
                  title="No investment slots found"
                  description={
                    activeTab !== "All" || debouncedSearch
                      ? "Try clearing your search or switching filter tabs."
                      : "Create your first investment slot to see it here."
                  }
                  actionLabel={
                    activeTab !== "All" || debouncedSearch ? "Clear Filters" : "New Slot"
                  }
                  onAction={() => {
                    if (activeTab !== "All" || debouncedSearch) {
                      setActiveTab("All");
                      setSearchInput("");
                    } else {
                      navigation.navigate("NewSlot");
                    }
                  }}
                />
              }
              contentContainerStyle={{
                paddingHorizontal: Spacing.lg,
                paddingBottom: insets.bottom + 110,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={slotsQuery.isRefetching && !slotsQuery.isFetchingNextPage}
                  onRefresh={handleRefresh}
                  tintColor={palette.primary}
                  colors={[palette.primaryContainer]}
                />
              }
            />
          )}
        </View>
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
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: FontFamily.soraBold,
    fontSize: 17,
  },
  headerSub: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 11,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  controls: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.dmRegular,
    fontSize: 14,
    paddingVertical: 0,
  },
  chipsRow: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  gridLeftCell: {
    paddingRight: Spacing.sm,
  },
  gridRightCell: {
    paddingLeft: Spacing.sm,
  },
  listPad: {
    padding: Spacing.lg,
  },
  footerLoader: {
    paddingVertical: Spacing.lg,
    alignItems: "center",
  },
});
