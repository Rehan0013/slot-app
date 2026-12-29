import React from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { BarChart3 } from "lucide-react-native";
import { api } from "@/api/endpoints";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { CapitalFlowChart } from "@/components/capital-flow-chart";
import { GlassCard } from "@/components/glass-card";
import { MonthlyTradeOverview } from "@/components/monthly-trade-overview";
import { DashboardSkeleton } from "@/components/skeleton";
import { ErrorState, OfflineBanner } from "@/components/state-views";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { formatCurrency } from "@/utils/finance";

export function AnalyticsScreen() {
  const { palette, isDark } = useAppTheme();
  const { isTablet, contentMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const analyticsQuery = useQuery({
    queryKey: ["analytics"],
    queryFn: api.getAnalytics,
  });

  const data = analyticsQuery.data;

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.centeredShell, { maxWidth: contentMaxWidth }]}>
        <View style={styles.header}>
          <View
            style={[
              styles.headerIcon,
              {
                backgroundColor: palette.iconSurfaceBg,
                borderColor: palette.iconSurfaceBorder,
              },
            ]}
          >
            <BarChart3 size={18} color={palette.primary} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: palette.onSurface }]}>
              Analytics & Metrics
            </Text>
            <Text style={[styles.headerSub, { color: palette.onSurfaceVariant }]}>
              ROI breakdown & monthly ledger
            </Text>
          </View>
        </View>

        {analyticsQuery.isLoading && !data ? (
          <View style={styles.pad}>
            <DashboardSkeleton />
          </View>
        ) : analyticsQuery.error && !data ? (
          <View style={styles.pad}>
            <ErrorState
              message={analyticsQuery.error.message}
              onRetry={() => {
                void analyticsQuery.refetch();
              }}
            />
          </View>
        ) : data ? (
          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: insets.bottom + 110 },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={analyticsQuery.isRefetching}
                onRefresh={() => {
                  void analyticsQuery.refetch();
                }}
                tintColor={palette.primary}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            <OfflineBanner />

            <View
              style={[
                styles.roiHeroCard,
                {
                  backgroundColor: palette.heroSurface,
                  borderColor: palette.heroBorder,
                  boxShadow: isDark
                    ? "0 14px 32px rgba(0, 0, 0, 0.45)"
                    : "0 10px 26px rgba(18, 28, 56, 0.08)",
                },
              ]}
            >
              <View style={styles.sectionHeader}>
                <View style={[styles.dot, { backgroundColor: palette.primary }]} />
                <Text style={[styles.heroCardTitle, { color: palette.heroText }]}>
                  Portfolio Performance
                </Text>
              </View>

              <Text style={[styles.eyebrow, { color: palette.heroMuted }]}>
                ROI MARGIN
              </Text>
              <View style={styles.perfRow}>
                <Text style={[styles.roiBig, { color: palette.primary }]}>
                  {data.summary.totalInvested > 0
                    ? `${((data.summary.totalProfit / data.summary.totalInvested) * 100).toFixed(1)}%`
                    : "0%"}
                </Text>
                <Text style={[styles.profitSub, { color: palette.heroMuted }]}>
                  {formatCurrency(data.summary.totalProfit)} net profit
                </Text>
              </View>

              <View
                style={[
                  styles.progressTrack,
                  {
                    backgroundColor: isDark
                      ? "rgba(255, 255, 255, 0.12)"
                      : palette.surfaceContainerHigh,
                  },
                ]}
              >
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: palette.primaryContainer,
                      width: `${Math.min(100, Math.max(8, data.summary.roiMarginPercent))}%`,
                    },
                  ]}
                />
              </View>
            </View>

            <CapitalFlowChart slots={data.slots} />

            <View style={styles.twoCol}>
              <GlassCard elevated accentStripe accentColor={palette.primaryContainer} style={styles.halfCard}>
                <Text style={[styles.eyebrowDark, { color: palette.onSurfaceVariant }]}>
                  FIX SLOTS
                </Text>
                <Text style={[styles.countBig, { color: palette.primary }]}>
                  {data.summary.fixCount}
                </Text>
                <Text style={[styles.countSub, { color: palette.onSurfaceVariant }]}>
                  slots recorded
                </Text>
              </GlassCard>
              <GlassCard elevated style={styles.halfCard}>
                <Text style={[styles.eyebrowDark, { color: palette.onSurfaceVariant }]}>
                  NON-FIX SLOTS
                </Text>
                <Text style={[styles.countBig, { color: palette.secondary }]}>
                  {data.summary.nonFixCount}
                </Text>
                <Text style={[styles.countSub, { color: palette.onSurfaceVariant }]}>
                  slots recorded
                </Text>
              </GlassCard>
            </View>

            <View style={isTablet ? styles.twoCol : styles.stackGap}>
              <GlassCard elevated style={[styles.statusCard, isTablet && styles.halfCard]}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.dot, { backgroundColor: palette.primary }]} />
                  <Text style={[styles.cardTitle, { color: palette.onSurface }]}>
                    Status Overview
                  </Text>
                </View>
                <View style={styles.statusRows}>
                  <View style={styles.statusRow}>
                    <Text style={[styles.statusLbl, { color: palette.primary }]}>Active</Text>
                    <Text style={[styles.statusNum, { color: palette.onSurface }]}>
                      {data.summary.activeCount}
                    </Text>
                  </View>
                  <View style={styles.statusRow}>
                    <Text style={[styles.statusLbl, { color: palette.onSurfaceVariant }]}>
                      Completed
                    </Text>
                    <Text style={[styles.statusNum, { color: palette.onSurface }]}>
                      {data.summary.completedCount}
                    </Text>
                  </View>
                  <View style={styles.statusRow}>
                    <Text style={[styles.statusLbl, { color: palette.error }]}>Overdue</Text>
                    <Text style={[styles.statusNum, { color: palette.onSurface }]}>
                      {data.summary.overdueCount}
                    </Text>
                  </View>
                </View>
              </GlassCard>

              <GlassCard elevated style={[styles.statusCard, isTablet && styles.halfCard]}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.dot, { backgroundColor: palette.secondary }]} />
                  <Text style={[styles.cardTitle, { color: palette.onSurface }]}>
                    Collected Fees Summary
                  </Text>
                </View>
                <View style={styles.twoCol}>
                  <View
                    style={[
                      styles.feeBox,
                      {
                        backgroundColor: isDark ? palette.inputBg : palette.surfaceContainerLow,
                        borderColor: palette.glassBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.feeLbl, { color: palette.onSurfaceVariant }]}>
                      TOTAL TDS
                    </Text>
                    <Text style={[styles.feeVal, { color: palette.primary }]}>
                      {formatCurrency(data.summary.totalTdsCollected)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.feeBox,
                      {
                        backgroundColor: isDark ? palette.inputBg : palette.surfaceContainerLow,
                        borderColor: palette.glassBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.feeLbl, { color: palette.onSurfaceVariant }]}>
                      TOTAL BOOKING
                    </Text>
                    <Text style={[styles.feeVal, { color: palette.secondary }]}>
                      {formatCurrency(data.summary.totalBookingCollected)}
                    </Text>
                  </View>
                </View>
              </GlassCard>
            </View>

            <View style={styles.sectionHeader}>
              <View style={[styles.dot, { backgroundColor: palette.secondary }]} />
              <Text style={[styles.cardTitle, { color: palette.onSurface }]}>
                Monthly Trade Overview
              </Text>
            </View>
            <MonthlyTradeOverview slots={data.slots} configs={data.configs} />
          </ScrollView>
        ) : null}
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
  stackGap: { gap: Spacing.lg },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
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
  pad: { padding: Spacing.lg },
  scroll: { padding: Spacing.lg, gap: Spacing.lg },
  roiHeroCard: {
    borderRadius: Radius.xxl,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.xs,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  heroCardTitle: { fontFamily: FontFamily.soraBold, fontSize: 15 },
  cardTitle: { fontFamily: FontFamily.soraBold, fontSize: 15 },
  eyebrow: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 0.9,
    marginTop: Spacing.md,
  },
  eyebrowDark: { fontFamily: FontFamily.dmBold, fontSize: 10, letterSpacing: 0.9 },
  perfRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 4,
  },
  roiBig: { fontFamily: FontFamily.soraExtraBold, fontSize: 28, fontVariant: ["tabular-nums"] },
  profitSub: { fontFamily: FontFamily.dmMedium, fontSize: 12, fontVariant: ["tabular-nums"] },
  progressTrack: {
    height: 8,
    borderRadius: Radius.full,
    overflow: "hidden",
    marginTop: Spacing.md,
  },
  progressFill: { height: "100%", borderRadius: Radius.full },
  twoCol: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.md },
  halfCard: { flex: 1, gap: 4 },
  countBig: {
    fontFamily: FontFamily.soraBold,
    fontSize: 26,
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
  countSub: { fontFamily: FontFamily.dmRegular, fontSize: 11 },
  statusCard: { gap: Spacing.md },
  statusRows: { gap: Spacing.sm },
  statusRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusLbl: { fontFamily: FontFamily.dmBold, fontSize: 13 },
  statusNum: { fontFamily: FontFamily.soraBold, fontSize: 15, fontVariant: ["tabular-nums"] },
  feeBox: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: "center",
    gap: 4,
  },
  feeLbl: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.7 },
  feeVal: { fontFamily: FontFamily.soraBold, fontSize: 15, fontVariant: ["tabular-nums"] },
});
