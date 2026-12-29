import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { FlashList } from "@shopify/flash-list";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import {
  ArrowUpRight,
  BarChart3,
  Eye,
  EyeOff,
  FileText,
  History,
  LogOut,
  Moon,
  Plus,
  Sun,
} from "lucide-react-native";
import { api } from "@/api/endpoints";
import { AnimatedNumber } from "@/components/animated-number";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { CapitalFlowChart } from "@/components/capital-flow-chart";
import { GlassCard } from "@/components/glass-card";
import { LogoutPopup } from "@/components/logout-popup";
import { PressableScale } from "@/components/pressable-scale";
import { DashboardSkeleton } from "@/components/skeleton";
import { SlotCard } from "@/components/slot-card";
import {
  EmptyState,
  ErrorState,
  OfflineBanner,
  PowerSaverNotice,
} from "@/components/state-views";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import type { RootStackParamList } from "@/navigation/types";
import { useAuth } from "@/providers/auth-provider";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import type { SlotDTO } from "@/types/api";
import { formatCurrency, getGreetingIST } from "@/utils/finance";
import { haptics } from "@/utils/haptics";

export function DashboardScreen() {
  const { user } = useAuth();
  const { palette, isDark, toggleTheme } = useAppTheme();
  const { isTablet, contentMaxWidth, numSlotColumns } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);

  const [masked, setMasked] = useState(false);
  const toggleRotation = useSharedValue(0);

  const themeBtnAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${toggleRotation.get()}deg` }],
  }));

  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: api.getAnalytics,
  });

  const paymentsQuery = useQuery({
    queryKey: ["all-payments"],
    queryFn: api.listAllPayments,
  });

  const slots = useMemo(() => analyticsQuery.data?.slots ?? [], [analyticsQuery.data]);
  const payments = useMemo(() => paymentsQuery.data ?? [], [paymentsQuery.data]);

  const totalInvested = useMemo(
    () => slots.reduce((sum, s) => sum + s.amount, 0),
    [slots]
  );
  const totalReturn = useMemo(
    () => slots.reduce((sum, s) => sum + s.netReturnAmount, 0),
    [slots]
  );
  const totalProfit = totalReturn - totalInvested;
  const completedCount = useMemo(
    () => slots.filter((s) => s.status === "COMPLETED").length,
    [slots]
  );
  const roiPercent = totalInvested > 0 ? Math.round((totalProfit / totalInvested) * 100) : 0;
  const compPercent = slots.length > 0 ? Math.round((completedCount / slots.length) * 100) : 0;

  const recentSlots = useMemo(
    () =>
      [...slots]
        .sort(
          (a, b) =>
            new Date(b.investmentDate).getTime() - new Date(a.investmentDate).getTime()
        )
        .slice(0, 10),
    [slots]
  );

  const isLoading = analyticsQuery.isLoading;
  const isRefreshing = analyticsQuery.isRefetching || paymentsQuery.isRefetching;

  const handleRefresh = () => {
    void analyticsQuery.refetch();
    void paymentsQuery.refetch();
  };

  const handleLogout = () => {
    setShowLogoutPopup(true);
  };

  const displayName = user?.name || user?.username || "Trader";
  const firstName = displayName.split(" ")[0];
  const initial = firstName[0]?.toUpperCase() ?? "T";
  const greeting = getGreetingIST();

  const renderHeader = () => (
    <View style={styles.listHeader}>
      <OfflineBanner />
      <PowerSaverNotice />

      {analyticsQuery.error && slots.length > 0 && (
        <ErrorState
          message={analyticsQuery.error.message}
          onRetry={handleRefresh}
        />
      )}

      {/* Hero Portfolio Card adapted for Light & Dark mode */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: palette.heroSurface,
            borderColor: palette.heroBorder,
            boxShadow: isDark
              ? "0 16px 36px rgba(0, 0, 0, 0.55)"
              : "0 12px 28px rgba(18, 28, 56, 0.10)",
          },
        ]}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width="100%" height="100%" viewBox="0 0 360 190" preserveAspectRatio="none">
            <Defs>
              <RadialGradient id="heroCobaltWash" cx="15%" cy="10%" r="75%">
                <Stop
                  offset="0%"
                  stopColor={palette.primaryContainer}
                  stopOpacity={isDark ? "0.28" : "0.14"}
                />
                <Stop offset="100%" stopColor={palette.heroSurface} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="360" height="190" fill="url(#heroCobaltWash)" />
            <Path
              d="M -10 155 Q 180 65 370 120"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1"
              strokeOpacity={isDark ? "0.28" : "0.22"}
            />
            <Path
              d="M 272 28 L 275 35 L 282 38 L 275 41 L 272 48 L 269 41 L 262 38 L 269 35 Z"
              fill={palette.secondary}
              fillOpacity={isDark ? "0.72" : "0.55"}
            />
            <Path
              d="M 225 78 L 227 83 L 232 85 L 227 87 L 225 92 L 223 87 L 218 85 L 223 83 Z"
              fill={isDark ? "#FFFFFF" : palette.primary}
              fillOpacity={isDark ? "0.40" : "0.32"}
            />
          </Svg>
        </View>

        <View style={[styles.heroTabAccent, { backgroundColor: palette.primaryContainer }]} />

        <View style={styles.heroTopRow}>
          <View style={styles.heroTitleCol}>
            <View style={styles.heroBadgeRow}>
              <Text style={[styles.heroEyebrow, { color: palette.heroMuted }]}>
                NET PORTFOLIO PROFIT
              </Text>
              <View style={[styles.liveChip, { backgroundColor: palette.secondaryGlow }]}>
                <ArrowUpRight size={11} color={palette.secondary} />
                <Text style={[styles.liveChipText, { color: palette.secondary }]}>
                  LIVE
                </Text>
              </View>
            </View>
            <AnimatedNumber
              value={totalProfit}
              formatter={formatCurrency}
              masked={masked}
              style={[styles.heroBalance, { color: palette.heroText }]}
            />
          </View>

          <Pressable
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={masked ? "Show portfolio values" : "Hide portfolio values"}
            onPress={() => {
              haptics.selection();
              setMasked((v) => !v);
            }}
            style={({ pressed }) => [
              styles.eyeBtn,
              { backgroundColor: palette.heroChipBg, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            {masked ? (
              <EyeOff size={18} color={palette.heroMuted} />
            ) : (
              <Eye size={18} color={palette.heroText} />
            )}
          </Pressable>
        </View>

        <View style={styles.heroFooterRow}>
          <View style={[styles.heroPill, { backgroundColor: palette.heroChipBg }]}>
            <Text style={[styles.heroPillLabel, { color: palette.heroMuted }]}>ROI</Text>
            <Text style={[styles.heroPillVal, { color: palette.primary }]}>
              +{roiPercent}%
            </Text>
          </View>
          <View style={[styles.heroPill, { backgroundColor: palette.heroChipBg }]}>
            <Text style={[styles.heroPillLabel, { color: palette.heroMuted }]}>COMPLETED</Text>
            <Text style={[styles.heroPillVal, { color: palette.heroText }]}>
              {compPercent}%
            </Text>
          </View>
          <View style={[styles.heroPill, { backgroundColor: palette.heroChipBg }]}>
            <Text style={[styles.heroPillLabel, { color: palette.heroMuted }]}>SLOTS</Text>
            <Text style={[styles.heroPillVal, { color: palette.secondary }]}>
              {slots.length}
            </Text>
          </View>
        </View>
      </View>

      {/* Circular Quick Actions */}
      <View style={[styles.quickActions, isTablet && styles.tabletQuickActions]}>
        {[
          {
            label: "New Slot",
            Icon: Plus,
            accent: true,
            onPress: () => navigation.navigate("NewSlot"),
          },
          {
            label: "All Slots",
            Icon: History,
            accent: false,
            onPress: () => navigation.navigate("MainTabs", { screen: "Activity" }),
          },
          {
            label: "Analytics",
            Icon: BarChart3,
            accent: false,
            onPress: () => navigation.navigate("MainTabs", { screen: "Analytics" }),
          },
          {
            label: "Prospectus",
            Icon: FileText,
            accent: false,
            onPress: () => navigation.navigate("Terms"),
          },
        ].map(({ label, Icon, accent, onPress }) => (
          <PressableScale
            key={label}
            haptic
            onPress={onPress}
            style={styles.quickActionItem}
          >
            <View
              style={[
                styles.quickActionCircle,
                {
                  backgroundColor: accent ? palette.primaryContainer : palette.glassBgElevated,
                  borderColor: accent ? palette.primaryContainer : palette.glassBorder,
                  boxShadow: accent
                    ? `0 8px 20px ${palette.primaryGlow}`
                    : isDark
                      ? "0 4px 12px rgba(0, 0, 0, 0.25)"
                      : "0 4px 14px rgba(11, 15, 29, 0.06)",
                },
              ]}
            >
              <Icon
                size={20}
                color={accent ? palette.onPrimaryContainer : palette.onSurface}
              />
            </View>
            <Text style={[styles.quickActionLabel, { color: palette.onSurfaceVariant }]}>
              {label}
            </Text>
          </PressableScale>
        ))}
      </View>

      {/* KPI Summary Cards (4 columns on tablet, 2x2 on phone) */}
      <View style={styles.kpiGrid}>
        <GlassCard elevated style={[styles.kpiCard, isTablet && styles.tabletKpiCard]}>
          <Text style={[styles.kpiLabel, { color: palette.onSurfaceVariant }]}>INVESTED</Text>
          <AnimatedNumber
            value={totalInvested}
            formatter={formatCurrency}
            masked={masked}
            style={[styles.kpiVal, { color: palette.onSurface }]}
          />
        </GlassCard>

        <GlassCard elevated style={[styles.kpiCard, isTablet && styles.tabletKpiCard]}>
          <Text style={[styles.kpiLabel, { color: palette.onSurfaceVariant }]}>RETURN</Text>
          <AnimatedNumber
            value={totalReturn}
            formatter={formatCurrency}
            masked={masked}
            style={[styles.kpiVal, { color: palette.secondary }]}
          />
        </GlassCard>

        <GlassCard
          elevated
          accentStripe
          accentColor={palette.primaryContainer}
          style={[
            styles.kpiCard,
            isTablet && styles.tabletKpiCard,
            {
              borderColor: isDark ? "rgba(143, 160, 255, 0.36)" : palette.primaryContainer,
            },
          ]}
        >
          <Text style={[styles.kpiLabel, { color: palette.primary }]}>NET PROFIT</Text>
          <AnimatedNumber
            value={totalProfit}
            formatter={formatCurrency}
            masked={masked}
            style={[styles.kpiVal, { color: palette.primary }]}
          />
        </GlassCard>

        <GlassCard elevated style={[styles.kpiCard, isTablet && styles.tabletKpiCard]}>
          <Text style={[styles.kpiLabel, { color: palette.onSurfaceVariant }]}>
            ROI / COMPLETION
          </Text>
          <View style={styles.kpiSplitRow}>
            <Text style={[styles.kpiVal, { color: palette.onSurface }]}>+{roiPercent}%</Text>
            <Text style={[styles.kpiSubVal, { color: palette.secondary }]}>
              {compPercent}% Done
            </Text>
          </View>
        </GlassCard>
      </View>

      <CapitalFlowChart slots={slots} masked={masked} />

      <View style={styles.sectionHeader}>
        <View style={styles.sectionLeft}>
          <View style={[styles.sectionDot, { backgroundColor: palette.primaryContainer }]} />
          <Text style={[styles.sectionTitle, { color: palette.onSurface }]}>
            Recent Investments
          </Text>
        </View>
        <Pressable
          hitSlop={8}
          onPress={() => navigation.navigate("MainTabs", { screen: "Activity" })}
        >
          <Text style={[styles.viewAllText, { color: palette.primary }]}>View all</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.centeredShell, { maxWidth: contentMaxWidth }]}>
          <View style={styles.topBar}>
            <View
              style={[
                styles.userPill,
                {
                  backgroundColor: palette.glassBgElevated,
                  borderColor: palette.glassBorder,
                },
              ]}
            >
              <View
                style={[
                  styles.avatarCircle,
                  {
                    backgroundColor: palette.iconSurfaceBg,
                    borderColor: palette.iconSurfaceBorder,
                  },
                ]}
              >
                <Text style={[styles.avatarInitial, { color: palette.primary }]}>
                  {initial}
                </Text>
              </View>
              <View>
                <Text style={[styles.greetingTxt, { color: palette.onSurfaceVariant }]}>
                  {greeting}
                </Text>
                <Text style={[styles.brandTitle, { color: palette.onSurface }]}>
                  {firstName} · Slots
                </Text>
              </View>
            </View>

            <View style={styles.topActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Toggle theme"
                onPress={() => {
                  haptics.selection();
                  toggleRotation.set(
                    withSpring(toggleRotation.get() + 180, { duration: 360, dampingRatio: 0.85 })
                  );
                  toggleTheme();
                }}
                style={({ pressed }) => [
                  styles.iconBtn,
                  {
                    backgroundColor: palette.glassBgElevated,
                    borderColor: palette.glassBorder,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Animated.View style={themeBtnAnimatedStyle}>
                  {isDark ? (
                    <Sun size={18} color={palette.secondary} />
                  ) : (
                    <Moon size={18} color={palette.onSurface} />
                  )}
                </Animated.View>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Log out"
                onPress={handleLogout}
                style={({ pressed }) => [
                  styles.iconBtn,
                  {
                    backgroundColor: palette.glassBgElevated,
                    borderColor: palette.glassBorder,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <LogOut size={17} color={palette.onSurfaceVariant} />
              </Pressable>
            </View>
          </View>

          {isLoading && slots.length === 0 ? (
            <View style={styles.loadingWrap}>
              <DashboardSkeleton />
            </View>
          ) : analyticsQuery.error && slots.length === 0 ? (
            <View style={styles.loadingWrap}>
              <ErrorState
                message={analyticsQuery.error.message}
                onRetry={handleRefresh}
              />
            </View>
          ) : (
            <FlashList
              key={`dash-cols-${numSlotColumns}`}
              numColumns={numSlotColumns}
              data={recentSlots}
              keyExtractor={(item: SlotDTO) => item.id}
              ListHeaderComponent={renderHeader}
              ListEmptyComponent={
                <EmptyState
                  title="No investment slots found"
                  description="Create your first slot to start tracking returns and payments."
                  actionLabel="Create Slot"
                  onAction={() => navigation.navigate("NewSlot")}
                />
              }
              renderItem={({ item, index }: { item: SlotDTO; index: number }) => (
                <SlotCard
                  slot={item}
                  payments={payments}
                  masked={masked}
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
              contentContainerStyle={{
                paddingHorizontal: Spacing.lg,
                paddingTop: Spacing.sm,
                paddingBottom: insets.bottom + 120,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  tintColor={palette.primary}
                  colors={[palette.primaryContainer]}
                />
              }
            />
          )}
        </View>

        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Add new slot"
          haptic
          onPress={() => navigation.navigate("NewSlot")}
          style={[
            styles.fab,
            {
              bottom: Math.max(insets.bottom, Spacing.md) + 76,
              backgroundColor: palette.primaryContainer,
              borderColor: palette.glassBorder,
              boxShadow: `0 10px 26px ${palette.primaryGlow}`,
            },
          ]}
        >
          <Plus size={25} color={palette.onPrimaryContainer} strokeWidth={2.7} />
        </PressableScale>

        <LogoutPopup
          visible={showLogoutPopup}
          onClose={() => setShowLogoutPopup(false)}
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
  topBar: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  userPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 14,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontFamily: FontFamily.soraBold,
    fontSize: 14,
  },
  greetingTxt: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 10,
  },
  brandTitle: {
    fontFamily: FontFamily.soraBold,
    fontSize: 13.5,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingWrap: {
    padding: Spacing.lg,
  },
  listHeader: {
    gap: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  heroCard: {
    borderRadius: Radius.xxl,
    borderWidth: 1,
    padding: Spacing.xl,
    overflow: "hidden",
    gap: Spacing.lg,
    position: "relative",
  },
  heroTabAccent: {
    position: "absolute",
    right: 0,
    top: 34,
    width: 12,
    height: 58,
    borderTopLeftRadius: Radius.md,
    borderBottomLeftRadius: Radius.md,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingRight: Spacing.md,
  },
  heroTitleCol: {
    flex: 1,
  },
  heroBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: 6,
  },
  heroEyebrow: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  liveChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: "rgba(56, 212, 245, 0.16)",
  },
  liveChipText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9,
    letterSpacing: 0.6,
  },
  heroBalance: {
    fontFamily: FontFamily.soraExtraBold,
    fontSize: 33,
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  eyeBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  heroFooterRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  heroPill: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  heroPillLabel: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  heroPillVal: {
    fontFamily: FontFamily.soraBold,
    fontSize: 14,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  quickActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  tabletQuickActions: {
    maxWidth: 520,
    alignSelf: "center",
    width: "100%",
  },
  quickActionItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  quickActionCircle: {
    width: 54,
    height: 54,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 11,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  kpiCard: {
    width: "48%",
    gap: 4,
  },
  tabletKpiCard: {
    width: "23.5%",
  },
  kpiLabel: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9.5,
    letterSpacing: 0.9,
  },
  kpiVal: {
    fontFamily: FontFamily.soraBold,
    fontSize: 18,
    fontVariant: ["tabular-nums"],
  },
  kpiSplitRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  kpiSubVal: {
    fontFamily: FontFamily.dmBold,
    fontSize: 11,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: Spacing.xs,
  },
  sectionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontFamily: FontFamily.soraBold,
    fontSize: 16,
  },
  viewAllText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
  },
  gridLeftCell: {
    paddingRight: Spacing.sm,
  },
  gridRightCell: {
    paddingLeft: Spacing.sm,
  },
  fab: {
    position: "absolute",
    right: Spacing.xl,
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
