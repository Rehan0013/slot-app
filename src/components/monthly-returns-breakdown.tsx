import React, { useMemo, useRef, useState } from "react";
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { haptics } from "@/utils/haptics";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import {
  computeMonthlyReturnsBreakdown,
  formatChartAxisCurrency,
  formatCurrency,
} from "@/utils/finance";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { GlassCard } from "./glass-card";

interface MonthlyReturnsBreakdownProps {
  slotId: string;
  amount: number;
  returnAmount: number;
  investmentDate: string;
  returnDate: string;
}

const POPOVER_W = 224;
const POPOVER_H = 88;

export const MonthlyReturnsBreakdown = React.memo(function MonthlyReturnsBreakdown({
  slotId,
  amount,
  returnAmount,
  investmentDate,
  returnDate,
}: MonthlyReturnsBreakdownProps) {
  const { palette, isDark } = useAppTheme();
  const { shouldReduceMotion } = useBatteryAndMotion();
  const { width: screenWidth, isTablet, chartMaxWidth } = useResponsiveLayout();
  const [measuredWidth, setMeasuredWidth] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const lastIndexRef = useRef<number | null>(null);

  const popoverX = useSharedValue(0);
  const popoverY = useSharedValue(0);
  const popoverOpacity = useSharedValue(0);

  const breakdown = useMemo(
    () =>
      computeMonthlyReturnsBreakdown(
        slotId,
        amount,
        returnAmount,
        investmentDate,
        returnDate
      ),
    [slotId, amount, returnAmount, investmentDate, returnDate]
  );

  const fallbackWidth = Math.min(chartMaxWidth, Math.max(280, screenWidth - Spacing.lg * 4));
  const svgWidth = measuredWidth > 0 ? Math.min(chartMaxWidth, measuredWidth) : fallbackWidth;
  const svgHeight = isTablet ? 264 : 232;
  const paddingLeft = 48;
  const paddingRight = 14;
  const paddingTop = 24;
  const paddingBottom = 30;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const maxClosing = Math.max(...breakdown.map((b) => b.closing), 1);
  const maxVal = maxClosing * 1.15;
  const gridLevels = [0, 0.25, 0.5, 0.75, 1];

  const barGap = breakdown.length > 8 ? 10 : 14;
  const totalGaps = barGap * Math.max(0, breakdown.length - 1);
  const barWidth = Math.max(
    12,
    Math.min(isTablet ? 40 : 34, (chartWidth - totalGaps) / Math.max(1, breakdown.length))
  );
  const totalBarsWidth =
    breakdown.length * barWidth + Math.max(0, breakdown.length - 1) * barGap;
  const startX = paddingLeft + Math.max(0, (chartWidth - totalBarsWidth) / 2);

  const focusBarAt = (xCoord: number) => {
    if (breakdown.length === 0) return;
    const step = barWidth + barGap;
    const rawIdx = Math.floor((xCoord - startX + barGap / 2) / Math.max(1, step));
    const idx = Math.max(0, Math.min(breakdown.length - 1, rawIdx));
    const item = breakdown[idx];
    if (item) {
      const centerX = startX + idx * step + barWidth / 2;
      const topY = paddingTop + (1 - item.closing / maxVal) * chartHeight;
      const targetX = Math.max(6, Math.min(svgWidth - POPOVER_W - 6, centerX - POPOVER_W / 2));
      const targetY =
        topY > POPOVER_H + 14
          ? topY - POPOVER_H - 10
          : Math.min(svgHeight - POPOVER_H - 18, topY + 14);

      if (lastIndexRef.current === null) {
        popoverX.set(targetX);
        popoverY.set(targetY);
        popoverOpacity.set(shouldReduceMotion ? 1 : withTiming(1, { duration: 140 }));
      } else {
        popoverX.set(
          shouldReduceMotion ? targetX : withSpring(targetX, { duration: 190, dampingRatio: 0.9 })
        );
        popoverY.set(
          shouldReduceMotion ? targetY : withSpring(targetY, { duration: 190, dampingRatio: 0.9 })
        );
      }
    }
    if (idx !== lastIndexRef.current) {
      lastIndexRef.current = idx;
      setSelectedIndex(idx);
      haptics.selection();
    }
  };

  const clearBarFocus = () => {
    lastIndexRef.current = null;
    popoverOpacity.set(shouldReduceMotion ? 0 : withTiming(0, { duration: 150 }));
    setSelectedIndex(null);
  };

  const panGesture = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      scheduleOnRN(focusBarAt, e.x);
    })
    .onUpdate((e) => {
      scheduleOnRN(focusBarAt, e.x);
    })
    .onFinalize(() => {
      scheduleOnRN(clearBarFocus);
    });

  const hoverGesture = Gesture.Hover()
    .onBegin((e) => {
      scheduleOnRN(focusBarAt, e.x);
    })
    .onUpdate((e) => {
      scheduleOnRN(focusBarAt, e.x);
    })
    .onFinalize(() => {
      scheduleOnRN(clearBarFocus);
    });

  const combinedGesture = Gesture.Simultaneous(panGesture, hoverGesture);

  const floatingStyle = useAnimatedStyle(() => ({
    opacity: popoverOpacity.get(),
    transform: [{ translateX: popoverX.get() }, { translateY: popoverY.get() }],
  }));

  if (breakdown.length === 0) return null;

  const activeItem = selectedIndex !== null ? breakdown[selectedIndex] : null;
  const basePillFill = isDark ? "#232D4D" : "#0B0F1D";
  const topPillFill = palette.primaryContainer;
  const pillRadius = Math.min(10, barWidth / 2);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0 && Math.abs(w - measuredWidth) > 4) {
      setMeasuredWidth(w);
    }
  };

  return (
    <View style={styles.section}>
      <GlassCard elevated style={styles.chartCard}>
        <View style={styles.headRow}>
          <View>
            <Text style={[styles.title, { color: palette.onSurface }]}>
              Monthly Returns Breakdown
            </Text>
            <Text style={[styles.subtitle, { color: palette.onSurfaceVariant }]}>
              Hover or drag across bars to follow monthly yield
            </Text>
          </View>
        </View>

        <View onLayout={handleLayout} style={styles.svgCenter}>
          <GestureDetector gesture={combinedGesture}>
            <View>
              <Svg width={svgWidth} height={svgHeight}>
                {gridLevels.map((lvl, idx) => {
                  const y = paddingTop + lvl * chartHeight;
                  const val = maxVal * (1 - lvl);
                  return (
                    <React.Fragment key={idx}>
                      <Line
                        x1={paddingLeft}
                        y1={y}
                        x2={svgWidth - paddingRight}
                        y2={y}
                        stroke={palette.outlineVariant}
                        strokeDasharray="3 5"
                        strokeOpacity={0.45}
                        strokeWidth={1}
                      />
                      <SvgText
                        x={paddingLeft - 8}
                        y={y + 4}
                        fill={palette.onSurfaceVariant}
                        fontSize={9}
                        fontWeight="bold"
                        textAnchor="end"
                        opacity={0.78}
                      >
                        {formatChartAxisCurrency(val)}
                      </SvgText>
                    </React.Fragment>
                  );
                })}

                {breakdown.map((item, idx) => {
                  const x = startX + idx * (barWidth + barGap);
                  const yClosing = paddingTop + (1 - item.closing / maxVal) * chartHeight;
                  const yOpening = paddingTop + (1 - item.opening / maxVal) * chartHeight;
                  const yBottom = paddingTop + chartHeight;

                  const baseHeight = Math.max(4, yBottom - yOpening - 2);
                  const profitHeight = Math.max(4, yOpening - yClosing - 2);
                  const isSelected = selectedIndex === idx;

                  return (
                    <React.Fragment key={item.monthIndex}>
                      {isSelected && (
                        <Rect
                          x={x - 5}
                          y={paddingTop - 6}
                          width={barWidth + 10}
                          height={chartHeight + 12}
                          fill={palette.primaryGlow}
                          rx={pillRadius + 3}
                        />
                      )}
                      <Rect
                        x={x}
                        y={yOpening + 2}
                        width={barWidth}
                        height={baseHeight}
                        fill={basePillFill}
                        rx={pillRadius}
                      />
                      <Rect
                        x={x}
                        y={yClosing}
                        width={barWidth}
                        height={profitHeight}
                        fill={topPillFill}
                        rx={pillRadius}
                      />
                      <SvgText
                        x={x + barWidth / 2}
                        y={svgHeight - 8}
                        fill={isSelected ? palette.primary : palette.onSurfaceVariant}
                        fontSize={9}
                        fontWeight={isSelected ? "bold" : "normal"}
                        textAnchor="middle"
                      >
                        {item.monthLabel}
                      </SvgText>
                    </React.Fragment>
                  );
                })}
              </Svg>
            </View>
          </GestureDetector>

          {activeItem && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.floatingTooltip,
                floatingStyle,
                {
                  backgroundColor: palette.heroSurface,
                  borderColor: palette.primaryContainer,
                },
              ]}
            >
              <View style={styles.tooltipTop}>
                <Text style={[styles.tooltipMonth, { color: palette.heroText }]}>
                  {activeItem.monthLabel.toUpperCase()}
                </Text>
                <View style={[styles.yieldBadge, { backgroundColor: palette.primaryContainer }]}>
                  <Text style={[styles.tooltipYield, { color: palette.onPrimaryContainer }]}>
                    +{activeItem.yieldPercent.toFixed(2)}%
                  </Text>
                </View>
              </View>
              <View style={styles.tooltipRow}>
                <View>
                  <Text style={[styles.tLabel, { color: palette.heroMuted }]}>OPENING</Text>
                  <Text style={[styles.tVal, { color: palette.heroText }]}>
                    {formatCurrency(activeItem.opening)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.tLabel, { color: palette.secondary }]}>PROFIT</Text>
                  <Text style={[styles.tVal, { color: palette.secondary }]}>
                    +{formatCurrency(activeItem.interest)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.tLabel, { color: palette.heroMuted }]}>CLOSING</Text>
                  <Text style={[styles.tVal, { color: palette.heroText }]}>
                    {formatCurrency(activeItem.closing)}
                  </Text>
                </View>
              </View>
            </Animated.View>
          )}
        </View>
      </GlassCard>

      {/* Ledger & Yield Breakdown Table */}
      <GlassCard elevated noPadding>
        <View style={[styles.tableHeaderBar, { borderBottomColor: palette.glassBorder }]}>
          <Text style={[styles.tableTitle, { color: palette.onSurface }]}>
            LEDGER & YIELD BREAKDOWN
          </Text>
        </View>

        <View
          style={[
            styles.tableRowHead,
            {
              backgroundColor: palette.surfaceContainerLow,
              borderBottomColor: palette.glassBorder,
            },
          ]}
        >
          <Text style={[styles.th, styles.colM, { color: palette.onSurfaceVariant }]}>M</Text>
          <Text style={[styles.th, styles.colMoney, { color: palette.onSurfaceVariant }]}>
            OPENING
          </Text>
          <Text style={[styles.th, styles.colMoney, { color: palette.onSurfaceVariant }]}>
            INTEREST
          </Text>
          <Text
            style={[
              styles.th,
              styles.colMoney,
              styles.textRight,
              { color: palette.onSurfaceVariant },
            ]}
          >
            CLOSING
          </Text>
        </View>

        {breakdown.map((row, idx) => {
          const isSelected = selectedIndex === idx;
          return (
            <Pressable
              key={row.monthIndex}
              onPress={() => {
                haptics.selection();
                setSelectedIndex((prev) => (prev === idx ? null : idx));
              }}
              style={[
                styles.tableRow,
                {
                  borderBottomColor: palette.glassBorder,
                  backgroundColor: isSelected ? palette.primaryGlow : "transparent",
                },
              ]}
            >
              <Text style={[styles.tdM, styles.colM, { color: palette.onSurfaceVariant }]}>
                {row.monthIndex}
              </Text>
              <Text style={[styles.td, styles.colMoney, { color: palette.onSurface }]}>
                {formatCurrency(row.opening)}
              </Text>
              <Text style={[styles.tdInterest, styles.colMoney, { color: palette.primary }]}>
                +{formatCurrency(row.interest)}
              </Text>
              <Text
                style={[
                  styles.tdClosing,
                  styles.colMoney,
                  styles.textRight,
                  { color: palette.onSurface },
                ]}
              >
                {formatCurrency(row.closing)}
              </Text>
            </Pressable>
          );
        })}
      </GlassCard>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    gap: Spacing.lg,
  },
  chartCard: {
    gap: Spacing.md,
  },
  headRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontFamily: FontFamily.soraBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 11,
    marginTop: 2,
  },
  svgCenter: {
    position: "relative",
    width: "100%",
    alignItems: "center",
  },
  floatingTooltip: {
    position: "absolute",
    top: 0,
    left: 0,
    width: POPOVER_W,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.xs,
    zIndex: 20,
    boxShadow: "0 12px 26px rgba(0, 0, 0, 0.35)",
  },
  tooltipTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tooltipMonth: {
    fontFamily: FontFamily.soraBold,
    fontSize: 11,
  },
  yieldBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  tooltipYield: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9.5,
  },
  tooltipRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  tLabel: {
    fontFamily: FontFamily.dmBold,
    fontSize: 8,
    letterSpacing: 0.4,
  },
  tVal: {
    fontFamily: FontFamily.soraBold,
    fontSize: 11.5,
    marginTop: 1,
    fontVariant: ["tabular-nums"],
  },
  tableHeaderBar: {
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  tableTitle: {
    fontFamily: FontFamily.soraBold,
    fontSize: 12,
    letterSpacing: 0.8,
  },
  tableRowHead: {
    flexDirection: "row",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  th: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 13,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    alignItems: "center",
  },
  colM: {
    width: 28,
  },
  colMoney: {
    flex: 1,
  },
  textRight: {
    textAlign: "right",
  },
  tdM: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  td: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  tdInterest: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  tdClosing: {
    fontFamily: FontFamily.soraBold,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
});
