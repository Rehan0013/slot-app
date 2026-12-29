import React from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import Svg, { Path } from "react-native-svg";
import {
  ArrowRight,
  BarChart2,
  History,
  LayoutDashboard,
  PiggyBank,
  PlusCircle,
  TrendingUp,
  Wallet,
} from "lucide-react-native";
import { api } from "@/api/endpoints";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { GlassCard } from "@/components/glass-card";
import { PressableScale } from "@/components/pressable-scale";
import { SkeletonBox } from "@/components/skeleton";
import { OfflineBanner } from "@/components/state-views";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import type { RootStackParamList } from "@/navigation/types";
import { useAuth } from "@/providers/auth-provider";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { formatCompactCurrency, getGreetingIST } from "@/utils/finance";

export function WelcomeScreen() {
  const { user } = useAuth();
  const { palette, isDark } = useAppTheme();
  const { isTablet } = useResponsiveLayout();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: api.getAnalytics,
  });

  const displayName = user?.name || user?.username || "User";
  const firstName = displayName.split(" ")[0];
  const greeting = getGreetingIST();

  const slots = data?.slots ?? [];
  const totalSlots = slots.length;
  const activeSlots = slots.filter((s) => s.status === "ACTIVE").length;
  const totalInvested = slots.reduce((sum, s) => sum + s.amount, 0);
  const totalReturn = slots.reduce((sum, s) => sum + s.returnAmount, 0);
  const totalProfit = totalReturn - totalInvested;

  const stats = [
    {
      label: "Total Invested",
      value: formatCompactCurrency(totalInvested),
      color: palette.secondary,
      stripe: false,
      Icon: Wallet,
    },
    {
      label: "Expected Return",
      value: formatCompactCurrency(totalReturn),
      color: palette.primary,
      stripe: false,
      Icon: TrendingUp,
    },
    {
      label: "Total Profit",
      value: formatCompactCurrency(totalProfit),
      color: palette.primary,
      stripe: true,
      Icon: PiggyBank,
    },
    {
      label: "Active Slots",
      value: `${activeSlots} / ${totalSlots}`,
      color: palette.tertiary,
      stripe: false,
      Icon: BarChart2,
    },
  ];

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={[styles.scroll, isTablet && styles.tabletScroll]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.container, isTablet && styles.tabletContainer]}>
            <OfflineBanner />

            <View style={styles.brandHeader}>
              <View
                style={[
                  styles.emblem,
                  {
                    backgroundColor: palette.iconSurfaceBg,
                    borderColor: palette.primaryContainer,
                    boxShadow: `0 12px 34px ${palette.primaryGlow}`,
                  },
                ]}
              >
                <Image
                  source={require("../../assets/icon.png")}
                  style={styles.emblemImg}
                  resizeMode="cover"
                />
              </View>
              <Text style={[styles.eyebrow, { color: palette.onSurfaceVariant }]}>
                SLOT TRACKER
              </Text>
            </View>

            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: palette.heroSurface,
                  borderColor: palette.heroBorder,
                  boxShadow: isDark
                    ? "0 16px 36px rgba(0, 0, 0, 0.35)"
                    : "0 10px 26px rgba(18, 28, 56, 0.08)",
                },
              ]}
            >
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <Svg width="100%" height="100%" viewBox="0 0 340 190" preserveAspectRatio="none">
                  <Path
                    d="M -20 165 Q 170 40 360 110"
                    fill="none"
                    stroke={palette.primaryContainer}
                    strokeWidth="1.2"
                    strokeOpacity={isDark ? "0.35" : "0.24"}
                  />
                  <Path
                    d="M 285 28 L 288 35 L 295 38 L 288 41 L 285 48 L 282 41 L 275 38 L 282 35 Z"
                    fill={palette.secondary}
                    fillOpacity={isDark ? "0.72" : "0.55"}
                  />
                  <Path
                    d="M 46 34 L 48 39 L 53 41 L 48 43 L 46 48 L 44 43 L 39 41 L 44 39 Z"
                    fill={isDark ? "#FFFFFF" : palette.primary}
                    fillOpacity={isDark ? "0.38" : "0.28"}
                  />
                </Svg>
              </View>

              <Text style={[styles.greetingEyebrow, { color: palette.heroMuted }]}>
                {greeting.toUpperCase()}
              </Text>
              <Text style={[styles.welcomeHeading, { color: palette.heroText }]}>
                Welcome back,
              </Text>
              <Text style={[styles.firstName, { color: palette.primary }]}>
                {firstName}
              </Text>
              <Text style={[styles.heroSub, { color: palette.heroMuted }]}>
                Your portfolio ledger & slot returns are synced.
              </Text>
            </View>

            {isLoading ? (
              <View style={styles.grid}>
                <SkeletonBox width={isTablet ? "23.5%" : "48%"} height={92} borderRadius={Radius.lg} />
                <SkeletonBox width={isTablet ? "23.5%" : "48%"} height={92} borderRadius={Radius.lg} />
                <SkeletonBox width={isTablet ? "23.5%" : "48%"} height={92} borderRadius={Radius.lg} />
                <SkeletonBox width={isTablet ? "23.5%" : "48%"} height={92} borderRadius={Radius.lg} />
              </View>
            ) : (
              totalSlots > 0 && (
                <View style={styles.grid}>
                  {stats.map((stat) => {
                    const Icon = stat.Icon;
                    return (
                      <GlassCard
                        key={stat.label}
                        elevated
                        accentStripe={stat.stripe}
                        accentColor={palette.primaryContainer}
                        style={[
                          styles.statCard,
                          isTablet && styles.tabletStatCard,
                          stat.stripe && { borderColor: palette.primaryContainer },
                        ]}
                      >
                        <View style={styles.statTop}>
                          <Icon size={15} color={stat.color} />
                          <Text
                            style={[styles.statLabel, { color: palette.onSurfaceVariant }]}
                            numberOfLines={1}
                          >
                            {stat.label}
                          </Text>
                        </View>
                        <Text style={[styles.statValue, { color: stat.color }]}>
                          {stat.value}
                        </Text>
                      </GlassCard>
                    );
                  })}
                </View>
              )
            )}

            <View style={styles.actions}>
              <PressableScale
                accessibilityRole="button"
                haptic
                onPress={() => navigation.replace("MainTabs")}
                style={[
                  styles.primaryCta,
                  {
                    backgroundColor: palette.primaryContainer,
                    boxShadow: `0 10px 26px ${palette.primaryGlow}`,
                  },
                ]}
              >
                <LayoutDashboard size={19} color={palette.onPrimaryContainer} />
                <Text style={[styles.primaryCtaText, { color: palette.onPrimaryContainer }]}>
                  Go to Dashboard
                </Text>
                <ArrowRight size={18} color={palette.onPrimaryContainer} />
              </PressableScale>

              <View style={styles.secondaryRow}>
                <PressableScale
                  accessibilityRole="button"
                  haptic
                  onPress={() => navigation.navigate("NewSlot")}
                  style={[
                    styles.secondaryBtn,
                    {
                      backgroundColor: palette.glassBgElevated,
                      borderColor: palette.glassBorder,
                    },
                  ]}
                >
                  <PlusCircle size={17} color={palette.primary} />
                  <Text style={[styles.secondaryText, { color: palette.onSurface }]}>
                    New Slot
                  </Text>
                </PressableScale>

                <PressableScale
                  accessibilityRole="button"
                  haptic
                  onPress={() =>
                    navigation.replace("MainTabs", { screen: "Activity" })
                  }
                  style={[
                    styles.secondaryBtn,
                    {
                      backgroundColor: palette.glassBgElevated,
                      borderColor: palette.glassBorder,
                    },
                  ]}
                >
                  <History size={17} color={palette.secondary} />
                  <Text style={[styles.secondaryText, { color: palette.onSurface }]}>
                    All Slots
                  </Text>
                </PressableScale>
              </View>
            </View>

            <Text style={[styles.footerNote, { color: palette.outline }]}>
              Signed in as <Text style={{ color: palette.onSurfaceVariant }}>{displayName}</Text>
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </AtmosphericBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
  },
  tabletScroll: {
    alignItems: "center",
  },
  container: {
    width: "100%",
    gap: Spacing.xl,
  },
  tabletContainer: {
    maxWidth: 680,
  },
  brandHeader: {
    alignItems: "center",
    gap: Spacing.sm,
  },
  emblem: {
    width: 82,
    height: 82,
    borderRadius: Radius.xxl,
    borderWidth: 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  emblemImg: {
    width: "100%",
    height: "100%",
  },
  eyebrow: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 3,
  },
  heroCard: {
    borderRadius: Radius.xxl,
    borderWidth: 1,
    alignItems: "center",
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
    overflow: "hidden",
    gap: 4,
  },
  greetingEyebrow: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10.5,
    letterSpacing: 2.2,
    marginBottom: 4,
  },
  welcomeHeading: {
    fontFamily: FontFamily.soraExtraBold,
    fontSize: 28,
    textAlign: "center",
  },
  firstName: {
    fontFamily: FontFamily.soraExtraBold,
    fontSize: 32,
    textAlign: "center",
  },
  heroSub: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 13.5,
    textAlign: "center",
    marginTop: 6,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  statCard: {
    width: "48%",
    gap: Spacing.sm,
  },
  tabletStatCard: {
    width: "23.5%",
  },
  statTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statLabel: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9.5,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    flex: 1,
  },
  statValue: {
    fontFamily: FontFamily.soraExtraBold,
    fontSize: 20,
    fontVariant: ["tabular-nums"],
  },
  actions: {
    gap: Spacing.md,
  },
  primaryCta: {
    height: 56,
    borderRadius: Radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  primaryCtaText: {
    fontFamily: FontFamily.soraBold,
    fontSize: 16,
  },
  secondaryRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryText: {
    fontFamily: FontFamily.soraBold,
    fontSize: 13,
  },
  footerNote: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 11,
    textAlign: "center",
  },
});
