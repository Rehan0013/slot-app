import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CandlestickChart,
  GitCompare,
  Info,
  Lock,
  Receipt,
  Scale,
  Ticket,
  TrendingUp,
} from "lucide-react-native";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { GlassCard } from "@/components/glass-card";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";

export function TermsScreen() {
  const { palette } = useAppTheme();
  const { isTablet, contentMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const generalTerms = [
    "There are 15 slots in every 15 days.",
    "Each slot is of ₹10,000 (Ten Thousand Rupees).",
    "It gives the profit according to slots came in a month.",
    "Profit always depends on trade and with 60, 90, 120 days return policy.",
    "There are two slots in a month — Fix slot and Non-Fix slot.",
  ];

  const fixRules = [
    { Icon: CalendarClock, text: "The fix slot occurs twice a month: on the 1st and the 15th day of month." },
    { Icon: Ticket, text: "If you want to book a slot, you will be charged ₹370 per slot." },
    { Icon: Receipt, text: "Once you earn a profit, a TDS charge of ₹170 will be deducted from your profit amount." },
    { Icon: TrendingUp, text: "The slot is fix, and the profit ranges between ₹2K and ₹5K." },
    { Icon: Info, text: "The exact profit amount you receive from the fix slot will depend on your total slot investment." },
  ];

  const nonFixRules = [
    { Icon: CalendarClock, text: "The non-fixed slot also occurs twice a month, on the 1st and the 15th day of month." },
    { Icon: Ticket, text: "If you want to book a slot, you will be charged ₹500 per slot." },
    { Icon: Receipt, text: "Once you earn a profit, a TDS charge of ₹270 will be deducted from your profit amount." },
    { Icon: CandlestickChart, text: "The slot is non fix, it depends on market." },
    { Icon: TrendingUp, text: "This slot starts from ₹7K and goes up to ₹20K." },
    { Icon: AlertTriangle, text: "Unlike the fix slot, there is no guaranteed profit with non-fix." },
  ];

  const comparison = [
    { label: "Slot Value", fix: "₹10,000", nonfix: "₹10,000" },
    { label: "Booking Fee", fix: "₹370", nonfix: "₹500" },
    { label: "TDS Charge", fix: "₹170", nonfix: "₹270" },
    { label: "Profit Range", fix: "₹2K – ₹5K", nonfix: "₹7K – ₹20K" },
    { label: "Guaranteed", fix: "Yes", nonfix: "No" },
    { label: "Depends On", fix: "Fixed Plan", nonfix: "Market" },
    { label: "Occurs", fix: "1st & 15th", nonfix: "1st & 15th" },
  ];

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
              Terms & Conditions
            </Text>
            <Text style={[styles.headerSub, { color: palette.onSurfaceVariant }]}>
              Official trading rules & fee table
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + 40 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <GlassCard
            elevated
            waveAccent
            accentColor={palette.primaryContainer}
            style={[
              styles.hero,
              {
                backgroundColor: palette.heroSurface,
                borderColor: palette.heroBorder,
              },
            ]}
          >
            <Text style={[styles.eyebrow, { color: palette.heroMuted }]}>
              OFFICIAL DOCUMENT
            </Text>
            <Text style={[styles.heroTitle, { color: palette.heroText }]}>
              Prospectus of Trade
            </Text>
            <Text style={[styles.heroSub, { color: palette.primary }]}>
              Fix & Non-Fix Trading
            </Text>
          </GlassCard>

          <GlassCard style={styles.card}>
            <View style={styles.cardHead}>
              <View style={[styles.iconBox, { backgroundColor: palette.primaryGlow, borderColor: palette.primary }]}>
                <Scale size={17} color={palette.primary} />
              </View>
              <Text style={[styles.cardTitle, { color: palette.onSurface }]}>
                Terms & Conditions
              </Text>
            </View>
            {generalTerms.map((pt, i) => (
              <View key={i} style={styles.numRow}>
                <View style={[styles.numCircle, { backgroundColor: palette.primaryGlow, borderColor: palette.primary }]}>
                  <Text style={[styles.numText, { color: palette.primary }]}>{i + 1}</Text>
                </View>
                <Text style={[styles.bodyText, { color: palette.onSurface }]}>{pt}</Text>
              </View>
            ))}
          </GlassCard>

          <View style={isTablet ? styles.tabletGrid : styles.rulesStack}>
          <GlassCard style={[styles.card, isTablet && styles.tabletHalfCard, { borderColor: palette.primary }]}>
            <View style={styles.cardHead}>
              <View style={[styles.iconBox, { backgroundColor: palette.primaryGlow, borderColor: palette.primary }]}>
                <Lock size={17} color={palette.primary} />
              </View>
              <Text style={[styles.cardTitle, { color: palette.primary, flex: 1 }]}>
                Fix Slot
              </Text>
              <View style={[styles.pill, { backgroundColor: palette.primaryGlow, borderColor: palette.primary }]}>
                <Text style={[styles.pillTxt, { color: palette.primary }]}>GUARANTEED</Text>
              </View>
            </View>

            {fixRules.map(({ Icon, text }, i) => (
              <View key={i} style={styles.ruleRow}>
                <Icon size={16} color={palette.primary} />
                <Text style={[styles.bodyText, { color: palette.onSurface }]}>{text}</Text>
              </View>
            ))}

            <View style={styles.statsRow}>
              <View style={[styles.statPill, { backgroundColor: palette.primaryGlow, borderColor: palette.primary }]}>
                <Text style={[styles.statLbl, { color: palette.primary }]}>BOOKING FEE</Text>
                <Text style={[styles.statVal, { color: palette.primary }]}>₹370</Text>
                <Text style={[styles.statSub, { color: palette.onSurfaceVariant }]}>per slot</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: palette.errorContainer, borderColor: palette.error }]}>
                <Text style={[styles.statLbl, { color: palette.error }]}>TDS DEDUCTION</Text>
                <Text style={[styles.statVal, { color: palette.error }]}>₹170</Text>
                <Text style={[styles.statSub, { color: palette.onSurfaceVariant }]}>from profit</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: palette.secondaryGlow, borderColor: palette.secondary }]}>
                <Text style={[styles.statLbl, { color: palette.secondary }]}>PROFIT RANGE</Text>
                <Text style={[styles.statVal, { color: palette.secondary }]}>₹2K–5K</Text>
                <Text style={[styles.statSub, { color: palette.onSurfaceVariant }]}>per slot</Text>
              </View>
            </View>
          </GlassCard>

          <GlassCard style={[styles.card, isTablet && styles.tabletHalfCard, { borderColor: palette.secondary }]}>
            <View style={styles.cardHead}>
              <View style={[styles.iconBox, { backgroundColor: palette.secondaryGlow, borderColor: palette.secondary }]}>
                <CandlestickChart size={17} color={palette.secondary} />
              </View>
              <Text style={[styles.cardTitle, { color: palette.secondary, flex: 1 }]}>
                Non-Fix Slot
              </Text>
              <View style={[styles.pill, { backgroundColor: palette.secondaryGlow, borderColor: palette.secondary }]}>
                <Text style={[styles.pillTxt, { color: palette.secondary }]}>MARKET-BASED</Text>
              </View>
            </View>

            {nonFixRules.map(({ Icon, text }, i) => (
              <View key={i} style={styles.ruleRow}>
                <Icon size={16} color={palette.secondary} />
                <Text style={[styles.bodyText, { color: palette.onSurface }]}>{text}</Text>
              </View>
            ))}

            <View style={styles.statsRow}>
              <View style={[styles.statPill, { backgroundColor: palette.secondaryGlow, borderColor: palette.secondary }]}>
                <Text style={[styles.statLbl, { color: palette.secondary }]}>BOOKING FEE</Text>
                <Text style={[styles.statVal, { color: palette.secondary }]}>₹500</Text>
                <Text style={[styles.statSub, { color: palette.onSurfaceVariant }]}>per slot</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: palette.errorContainer, borderColor: palette.error }]}>
                <Text style={[styles.statLbl, { color: palette.error }]}>TDS DEDUCTION</Text>
                <Text style={[styles.statVal, { color: palette.error }]}>₹270</Text>
                <Text style={[styles.statSub, { color: palette.onSurfaceVariant }]}>from profit</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: palette.primaryGlow, borderColor: palette.primary }]}>
                <Text style={[styles.statLbl, { color: palette.primary }]}>PROFIT RANGE</Text>
                <Text style={[styles.statVal, { color: palette.primary }]}>₹7K–20K</Text>
                <Text style={[styles.statSub, { color: palette.onSurfaceVariant }]}>per slot</Text>
              </View>
            </View>
          </GlassCard>
          </View>

          <GlassCard noPadding>
            <View style={[styles.cmpHead, { borderBottomColor: palette.glassBorder }]}>
              <GitCompare size={18} color={palette.primary} />
              <Text style={[styles.cardTitle, { color: palette.onSurface }]}>
                Slot Comparison
              </Text>
            </View>
            <View style={[styles.cmpThRow, { backgroundColor: palette.surfaceContainerLow }]}>
              <Text style={[styles.cmpTh, styles.cmpCol1, { color: palette.onSurfaceVariant }]}>
                DETAIL
              </Text>
              <Text style={[styles.cmpTh, styles.cmpCol2, { color: palette.primary }]}>
                FIX SLOT
              </Text>
              <Text style={[styles.cmpTh, styles.cmpCol2, { color: palette.secondary }]}>
                NON-FIX
              </Text>
            </View>
            {comparison.map((row, idx) => (
              <View
                key={row.label}
                style={[
                  styles.cmpRow,
                  {
                    borderTopColor: palette.glassBorder,
                    backgroundColor: idx % 2 === 0 ? palette.inputBg : "transparent",
                  },
                ]}
              >
                <Text style={[styles.cmpLabel, styles.cmpCol1, { color: palette.onSurfaceVariant }]}>
                  {row.label}
                </Text>
                <Text style={[styles.cmpVal, styles.cmpCol2, { color: palette.primary }]}>
                  {row.fix}
                </Text>
                <Text style={[styles.cmpVal, styles.cmpCol2, { color: palette.secondary }]}>
                  {row.nonfix}
                </Text>
              </View>
            ))}
          </GlassCard>

          <GlassCard style={[styles.card, { borderColor: palette.error }]}>
            <View style={styles.cardHead}>
              <AlertTriangle size={18} color={palette.error} />
              <Text style={[styles.cardTitle, { color: palette.error }]}>Disclaimer</Text>
            </View>
            <Text style={[styles.disclaimer, { color: palette.onSurfaceVariant }]}>
              All investments are subject to market risks. Profit from Non-Fix slots is not guaranteed and depends entirely on market conditions. Please read all terms carefully and invest responsibly. This document serves as the official prospectus of trade.
            </Text>
          </GlassCard>
        </ScrollView>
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
  rulesStack: { gap: Spacing.lg },
  tabletGrid: {
    flexDirection: "row",
    gap: Spacing.md,
    alignItems: "stretch",
  },
  tabletHalfCard: { flex: 1 },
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
  scroll: { padding: Spacing.lg, gap: Spacing.lg },
  hero: { alignItems: "center", paddingVertical: Spacing.xxl, gap: 4 },
  eyebrow: { fontFamily: FontFamily.dmBold, fontSize: 10, letterSpacing: 2 },
  heroTitle: { fontFamily: FontFamily.soraExtraBold, fontSize: 24, textAlign: "center" },
  heroSub: { fontFamily: FontFamily.soraSemiBold, fontSize: 14 },
  card: { gap: Spacing.md },
  cardHead: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontFamily: FontFamily.soraBold, fontSize: 15 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, borderWidth: 1 },
  pillTxt: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.6 },
  numRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.md },
  numCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  numText: { fontFamily: FontFamily.dmBold, fontSize: 11 },
  ruleRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.md },
  bodyText: { flex: 1, fontFamily: FontFamily.dmRegular, fontSize: 13, lineHeight: 20 },
  statsRow: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.xs },
  statPill: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: "center",
    gap: 2,
  },
  statLbl: { fontFamily: FontFamily.dmBold, fontSize: 8, letterSpacing: 0.5, textAlign: "center" },
  statVal: { fontFamily: FontFamily.soraExtraBold, fontSize: 15 },
  statSub: { fontFamily: FontFamily.dmRegular, fontSize: 9 },
  cmpHead: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, padding: Spacing.lg, borderBottomWidth: 1 },
  cmpThRow: { flexDirection: "row", paddingHorizontal: Spacing.lg, paddingVertical: 10 },
  cmpTh: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.7 },
  cmpCol1: { flex: 1.1 },
  cmpCol2: { flex: 1, textAlign: "center" },
  cmpRow: { flexDirection: "row", paddingHorizontal: Spacing.lg, paddingVertical: 12, borderTopWidth: 1 },
  cmpLabel: { fontFamily: FontFamily.dmMedium, fontSize: 12 },
  cmpVal: { fontFamily: FontFamily.dmBold, fontSize: 12 },
  disclaimer: { fontFamily: FontFamily.dmRegular, fontSize: 12, lineHeight: 19 },
});
