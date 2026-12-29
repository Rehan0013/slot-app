import React, { useEffect, useMemo, useRef, useState } from "react";
import { type LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { haptics } from "@/utils/haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import { useAppTheme } from "@/providers/theme-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import type { SlotDTO } from "@/types/api";
import {
  computeCapitalFlowTimeline,
  formatChartAxisCurrency,
  formatCurrency,
} from "@/utils/finance";
import { FontFamily, Motion, Radius, Spacing } from "@/theme/tokens";
import { GlassCard } from "./glass-card";

interface CapitalFlowChartProps {
  slots: Pick<SlotDTO, "investmentDate" | "returnDate" | "amount" | "netReturnAmount">[];
  masked?: boolean;
}

const FLOATING_CARD_W = 204;
const FLOATING_CARD_H = 82;

function getSmoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  let path = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cpX1 = p0.x + (p1.x - p0.x) / 2;
    const cpY1 = p0.y;
    const cpX2 = p0.x + (p1.x - p0.x) / 2;
    const cpY2 = p1.y;
    path += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
  }
  return path;
}

export const CapitalFlowChart = React.memo(function CapitalFlowChart({
  slots,
  masked = false,
}: CapitalFlowChartProps) {
  const { palette, isDark } = useAppTheme();
  const { shouldReduceMotion } = useBatteryAndMotion();
  const { width: screenWidth, isTablet, chartMaxWidth } = useResponsiveLayout();

  const [measuredWidth, setMeasuredWidth] = useState<number>(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const lastIndexRef = useRef<number | null>(null);

  const revealOpacity = useSharedValue(shouldReduceMotion ? 1 : 0);
  const popoverX = useSharedValue(0);
  const popoverY = useSharedValue(0);
  const popoverOpacity = useSharedValue(0);
  const popoverScale = useSharedValue(0.95);

  const data = useMemo(() => computeCapitalFlowTimeline(slots), [slots]);

  useEffect(() => {
    if (shouldReduceMotion) {
      revealOpacity.set(1);
      return;
    }
    revealOpacity.set(0);
    revealOpacity.set(withTiming(1, { duration: Motion.chartRevealMs, easing: Motion.easeOut }));
  }, [data.length, shouldReduceMotion, revealOpacity]);

  const chartRevealStyle = useAnimatedStyle(() => ({
    opacity: revealOpacity.get(),
  }));

  const fallbackWidth = Math.min(chartMaxWidth, Math.max(280, screenWidth - Spacing.lg * 4));
  const svgWidth = measuredWidth > 0 ? Math.min(chartMaxWidth, measuredWidth) : fallbackWidth;
  const svgHeight = isTablet ? 260 : 226;
  const paddingLeft = 48;
  const paddingRight = 16;
  const paddingTop = 28;
  const paddingBottom = 30;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const { points, pathInvested, pathReturns, areaInvested, areaReturns, maxVal, xLabels, peakIndex } =
    useMemo(() => {
      if (data.length === 0) {
        return {
          points: [],
          pathInvested: "",
          pathReturns: "",
          areaInvested: "",
          areaReturns: "",
          maxVal: 100000,
          xLabels: [],
          peakIndex: 0,
        };
      }

      const computedMax = Math.max(
        ...data.map((d) => Math.max(d.invested, d.returns)),
        100000
      );

      let maxRet = -1;
      let peakIdx = 0;

      const pts = data.map((d, i) => {
        if (d.returns >= maxRet) {
          maxRet = d.returns;
          peakIdx = i;
        }
        const ratio = data.length > 1 ? i / (data.length - 1) : 0.5;
        const x = paddingLeft + ratio * chartWidth;
        const yInvested = svgHeight - paddingBottom - (d.invested / computedMax) * chartHeight;
        const yReturns = svgHeight - paddingBottom - (d.returns / computedMax) * chartHeight;
        return { x, yInvested, yReturns, ...d };
      });

      const invPts = pts.map((p) => ({ x: p.x, y: p.yInvested }));
      const retPts = pts.map((p) => ({ x: p.x, y: p.yReturns }));
      const pInv = getSmoothPath(invPts);
      const pRet = getSmoothPath(retPts);
      const baseLineY = svgHeight - paddingBottom;

      const aInv =
        invPts.length > 0
          ? `${pInv} L ${invPts[invPts.length - 1].x} ${baseLineY} L ${invPts[0].x} ${baseLineY} Z`
          : "";
      const aRet =
        retPts.length > 0
          ? `${pRet} L ${retPts[retPts.length - 1].x} ${baseLineY} L ${retPts[0].x} ${baseLineY} Z`
          : "";

      const labels = pts.filter((_, idx) => {
        if (pts.length <= 6 || isTablet) return pts.length <= 12 || idx % 2 === 0;
        if (pts.length <= 12) return idx % 2 === 0;
        return idx % 3 === 0;
      });

      return {
        points: pts,
        pathInvested: pInv,
        pathReturns: pRet,
        areaInvested: aInv,
        areaReturns: aRet,
        maxVal: computedMax,
        xLabels: labels,
        peakIndex: peakIdx,
      };
    }, [data, chartWidth, chartHeight, paddingLeft, svgHeight, paddingBottom, isTablet]);

  const updateScrubIndex = (xCoord: number) => {
    if (points.length === 0) return;
    const relativeX = xCoord - paddingLeft;
    const percent = Math.max(0, Math.min(1, relativeX / Math.max(1, chartWidth)));
    const idx = Math.round(percent * (points.length - 1));
    const pt = points[idx];
    if (pt) {
      const targetX = Math.max(6, Math.min(svgWidth - FLOATING_CARD_W - 6, xCoord - FLOATING_CARD_W / 2));
      const targetY =
        pt.yReturns > FLOATING_CARD_H + 14
          ? pt.yReturns - FLOATING_CARD_H - 12
          : Math.min(svgHeight - FLOATING_CARD_H - 18, pt.yReturns + 16);

      if (lastIndexRef.current === null) {
        popoverX.set(targetX);
        popoverY.set(targetY);
        popoverOpacity.set(shouldReduceMotion ? 1 : withTiming(1, { duration: 140 }));
        popoverScale.set(shouldReduceMotion ? 1 : withSpring(1, { duration: 200, dampingRatio: 0.9 }));
      } else {
        popoverX.set(
          shouldReduceMotion ? targetX : withSpring(targetX, { duration: 180, dampingRatio: 0.92 })
        );
        popoverY.set(
          shouldReduceMotion ? targetY : withSpring(targetY, { duration: 180, dampingRatio: 0.92 })
        );
      }
    }
    if (idx !== lastIndexRef.current) {
      lastIndexRef.current = idx;
      setActiveIndex(idx);
      haptics.selection();
    }
  };

  const clearScrub = () => {
    lastIndexRef.current = null;
    popoverOpacity.set(shouldReduceMotion ? 0 : withTiming(0, { duration: 150 }));
    popoverScale.set(shouldReduceMotion ? 1 : withTiming(0.95, { duration: 150 }));
    setActiveIndex(null);
  };

  const panGesture = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      scheduleOnRN(updateScrubIndex, e.x);
    })
    .onUpdate((e) => {
      scheduleOnRN(updateScrubIndex, e.x);
    })
    .onFinalize(() => {
      scheduleOnRN(clearScrub);
    });

  const hoverGesture = Gesture.Hover()
    .onBegin((e) => {
      scheduleOnRN(updateScrubIndex, e.x);
    })
    .onUpdate((e) => {
      scheduleOnRN(updateScrubIndex, e.x);
    })
    .onFinalize(() => {
      scheduleOnRN(clearScrub);
    });

  const combinedGesture = Gesture.Simultaneous(panGesture, hoverGesture);

  const floatingAnimatedStyle = useAnimatedStyle(() => ({
    opacity: popoverOpacity.get(),
    transform: [
      { translateX: popoverX.get() },
      { translateY: popoverY.get() },
      { scale: popoverScale.get() },
    ],
  }));

  const handleWrapLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0 && Math.abs(w - measuredWidth) > 4) {
      setMeasuredWidth(w);
    }
  };

  if (data.length === 0) {
    return (
      <GlassCard waveAccent style={styles.emptyCard}>
        <Text style={[styles.emptyText, { color: palette.onSurfaceVariant }]}>
          Add investment slots to view capital flow analytics.
        </Text>
      </GlassCard>
    );
  }

  const activePoint = activeIndex !== null ? points[activeIndex] : null;
  const focusPoint = activePoint ?? points[peakIndex];
  const activeRoi =
    activePoint && activePoint.invested > 0
      ? ((activePoint.returns - activePoint.invested) / activePoint.invested) * 100
      : 0;

  const gridLevels = [0, 0.25, 0.5, 0.75, 1];
  const accentLine = isDark ? "#7C8DFF" : "#5668FF";
  const investedColor = isDark ? "#64748B" : "#1E293B";

  return (
    <GlassCard elevated style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View>
            <Text style={[styles.title, { color: palette.onSurface }]}>
              Capital Flow
            </Text>
            <Text style={[styles.subtitle, { color: palette.onSurfaceVariant }]}>
              Hover or drag across chart to inspect valuations
            </Text>
          </View>
          <View
            style={[
              styles.peakPill,
              {
                backgroundColor: isDark ? palette.iconSurfaceBg : palette.surfaceContainerHigh,
                borderColor: palette.iconSurfaceBorder,
              },
            ]}
          >
            <Text style={[styles.peakPillText, { color: palette.primary }]}>
              PEAK {masked ? "••••" : formatChartAxisCurrency(points[peakIndex]?.returns ?? 0)}
            </Text>
          </View>
        </View>
      </View>

      <View onLayout={handleWrapLayout} style={styles.chartContainer}>
        <GestureDetector gesture={combinedGesture}>
          <Animated.View style={[styles.chartWrap, chartRevealStyle]}>
            <Svg width={svgWidth} height={svgHeight}>
              <Defs>
                <SvgGradient id="gradInv" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={investedColor} stopOpacity={isDark ? "0.18" : "0.10"} />
                  <Stop offset="100%" stopColor={investedColor} stopOpacity="0" />
                </SvgGradient>
                <SvgGradient id="gradRet" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={accentLine} stopOpacity={isDark ? "0.36" : "0.32"} />
                  <Stop offset="100%" stopColor={accentLine} stopOpacity="0" />
                </SvgGradient>
                <SvgGradient id="spotlightBand" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={palette.secondary} stopOpacity={isDark ? "0.24" : "0.20"} />
                  <Stop offset="100%" stopColor={palette.secondary} stopOpacity="0.02" />
                </SvgGradient>
              </Defs>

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
                      {masked ? "••" : formatChartAxisCurrency(val)}
                    </SvgText>
                  </React.Fragment>
                );
              })}

              {focusPoint && (
                <Rect
                  x={Math.max(paddingLeft, focusPoint.x - 18)}
                  y={paddingTop}
                  width={36}
                  height={chartHeight}
                  fill="url(#spotlightBand)"
                  rx={6}
                />
              )}

              <Path d={areaInvested} fill="url(#gradInv)" />
              <Path d={areaReturns} fill="url(#gradRet)" />

              <Path
                d={pathInvested}
                fill="none"
                stroke={investedColor}
                strokeWidth={1.9}
                strokeDasharray="4 3"
                strokeLinecap="round"
              />
              <Path
                d={pathReturns}
                fill="none"
                stroke={accentLine}
                strokeWidth={3}
                strokeLinecap="round"
              />

              {xLabels.map((p, idx) => (
                <SvgText
                  key={idx}
                  x={p.x}
                  y={svgHeight - 8}
                  fill={
                    activePoint?.label === p.label
                      ? palette.primary
                      : palette.onSurfaceVariant
                  }
                  fontSize={9}
                  fontWeight={activePoint?.label === p.label ? "bold" : "normal"}
                  textAnchor="middle"
                  opacity={0.9}
                >
                  {p.label}
                </SvgText>
              ))}

              {focusPoint && (
                <>
                  <Line
                    x1={focusPoint.x}
                    y1={paddingTop}
                    x2={focusPoint.x}
                    y2={svgHeight - paddingBottom}
                    stroke={isDark ? "#FFFFFF" : "#0B0F1D"}
                    strokeOpacity={activePoint ? 0.78 : 0.25}
                    strokeWidth={1.4}
                  />
                  {activePoint && (
                    <Circle
                      cx={activePoint.x}
                      cy={activePoint.yInvested}
                      r={4.5}
                      fill={investedColor}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  )}
                  <Circle
                    cx={focusPoint.x}
                    cy={focusPoint.yReturns}
                    r={activePoint ? 6 : 4.5}
                    fill={palette.secondary}
                    stroke={isDark ? "#070912" : "#FFFFFF"}
                    strokeWidth={2}
                  />
                </>
              )}
            </Svg>
          </Animated.View>
        </GestureDetector>

        {activePoint && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floatingTooltip,
              floatingAnimatedStyle,
              {
                backgroundColor: palette.heroSurface,
                borderColor: palette.primaryContainer,
              },
            ]}
          >
            <View style={styles.tooltipTopRow}>
              <Text style={[styles.tooltipMonth, { color: palette.primary }]}>
                {activePoint.label.toUpperCase()}
              </Text>
              <Text style={[styles.tooltipRoi, { color: palette.secondary }]}>
                +{activeRoi.toFixed(1)}%
              </Text>
            </View>
            <View style={styles.tooltipValsRow}>
              <View>
                <Text style={[styles.tooltipLabel, { color: palette.heroMuted }]}>
                  Invested
                </Text>
                <Text style={[styles.tooltipVal, { color: palette.heroText }]}>
                  {masked ? "••••" : formatCurrency(activePoint.invested)}
                </Text>
              </View>
              <View style={styles.tooltipRightAlign}>
                <Text style={[styles.tooltipLabel, { color: palette.secondary }]}>
                  Return
                </Text>
                <Text style={[styles.tooltipVal, { color: palette.secondary }]}>
                  {masked ? "••••" : formatCurrency(activePoint.returns)}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}
      </View>

      <View style={[styles.legend, { borderTopColor: palette.glassBorder }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: accentLine }]} />
          <Text style={[styles.legendText, { color: palette.onSurfaceVariant }]}>
            Expected Return
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, { backgroundColor: investedColor }]} />
          <Text style={[styles.legendText, { color: palette.onSurfaceVariant }]}>
            Invested Capital
          </Text>
        </View>
      </View>
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
  },
  emptyText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 13,
    textAlign: "center",
  },
  header: {
    gap: 2,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.sm,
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
  peakPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  peakPillText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 0.5,
    fontVariant: ["tabular-nums"],
  },
  chartContainer: {
    position: "relative",
    width: "100%",
    alignItems: "center",
  },
  chartWrap: {
    alignItems: "center",
  },
  floatingTooltip: {
    position: "absolute",
    top: 0,
    left: 0,
    width: FLOATING_CARD_W,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    gap: 4,
    zIndex: 20,
    boxShadow: "0 12px 26px rgba(0, 0, 0, 0.35)",
  },
  tooltipTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tooltipMonth: {
    fontFamily: FontFamily.soraBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  tooltipRoi: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10.5,
    fontVariant: ["tabular-nums"],
  },
  tooltipValsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  tooltipRightAlign: {
    alignItems: "flex-end",
  },
  tooltipLabel: {
    fontFamily: FontFamily.dmBold,
    fontSize: 8.5,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tooltipVal: {
    fontFamily: FontFamily.soraBold,
    fontSize: 12,
    marginTop: 1,
    fontVariant: ["tabular-nums"],
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.xl,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendSwatch: {
    width: 14,
    height: 5,
    borderRadius: 3,
  },
  legendText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
});
