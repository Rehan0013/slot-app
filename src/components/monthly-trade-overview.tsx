import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { haptics } from "@/utils/haptics";
import type { RootStackParamList } from "@/navigation/types";
import {
  ArrowRight,
  Calendar,
  Edit3,
  Info,
  Lock,
  Receipt,
  ShieldCheck,
  TableProperties,
  Ticket,
  TrendingUp,
  X,
} from "lucide-react-native";
import { api } from "@/api/endpoints";
import { GlassCard } from "@/components/glass-card";
import { PressableScale } from "@/components/pressable-scale";
import { useAppTheme } from "@/providers/theme-provider";
import { useKeyboardScroll } from "@/hooks/use-keyboard-scroll";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import type { MonthlyConfigDTO, SlotDTO } from "@/types/api";
import {
  formatCurrency,
  formatIndianDate,
  getDurationBucket,
  getDurationDays,
  getMonthKey,
  getMonthLabel,
} from "@/utils/finance";
import { monthlyConfigFormSchema } from "@/validators/schemas";

interface MonthlyTradeOverviewProps {
  slots: SlotDTO[];
  configs: Record<string, MonthlyConfigDTO>;
}

export const MonthlyTradeOverview = React.memo(function MonthlyTradeOverview({
  slots,
  configs,
}: MonthlyTradeOverviewProps) {
  const { palette } = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();

  const grouped = useMemo(() => {
    const map: Record<string, SlotDTO[]> = {};
    for (const slot of slots) {
      const key = getMonthKey(slot.investmentDate);
      if (!map[key]) map[key] = [];
      map[key].push(slot);
    }
    return map;
  }, [slots]);

  const months = useMemo(
    () => Object.keys(grouped).sort((a, b) => b.localeCompare(a)),
    [grouped]
  );

  const [selectedMonthState, setSelectedMonthState] = useState<string>("");
  const selectedMonth =
    selectedMonthState && grouped[selectedMonthState]
      ? selectedMonthState
      : (months[0] ?? "");

  const [isEditingConfig, setIsEditingConfig] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const {
    scrollRef: modalScrollRef,
    keyboardHeight: modalKbHeight,
    isKeyboardOpen: modalKbOpen,
    handleScroll: handleModalScroll,
    focusField: focusModalField,
  } = useKeyboardScroll(120);
  const perSlotRef = useRef<View | null>(null);
  const monthLabelRef = useRef<View | null>(null);
  const yearLabelRef = useRef<View | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [configForm, setConfigForm] = useState({
    perSlotAmount: "10000",
    investmentDate: "",
    monthLabel: "",
    yearLabel: "",
  });

  const saveConfigMutation = useMutation({
    mutationFn: (payload: {
      monthKey: string;
      perSlotAmount: number;
      investmentDate: string | null;
      monthLabel: string | null;
      yearLabel: string | null;
    }) =>
      api.upsertMonthlyConfig(payload.monthKey, {
        perSlotAmount: payload.perSlotAmount,
        investmentDate: payload.investmentDate,
        monthLabel: payload.monthLabel,
        yearLabel: payload.yearLabel,
      }),
    onSuccess: () => {
      haptics.success();
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      setIsEditingConfig(false);
    },
    onError: (err) => {
      setConfigError(err.message);
      haptics.error();
    },
  });

  const monthSlots = useMemo(
    () => grouped[selectedMonth] ?? [],
    [grouped, selectedMonth]
  );
  const currentConfig = configs[selectedMonth];

  const durationRows = useMemo(() => {
    const buckets: Record<
      60 | 90 | 120,
      { fix: number; nonFix: number; fixCount: number; nonFixCount: number }
    > = {
      60: { fix: 0, nonFix: 0, fixCount: 0, nonFixCount: 0 },
      90: { fix: 0, nonFix: 0, fixCount: 0, nonFixCount: 0 },
      120: { fix: 0, nonFix: 0, fixCount: 0, nonFixCount: 0 },
    };

    for (const slot of monthSlots) {
      const days = getDurationDays(slot.investmentDate, slot.returnDate);
      const bucket = getDurationBucket(days);
      if (!bucket) continue;
      const qty = slot.quantity ?? 1;
      if (slot.type === "FIX") {
        buckets[bucket].fix += slot.amount;
        buckets[bucket].fixCount += qty;
      } else {
        buckets[bucket].nonFix += slot.amount;
        buckets[bucket].nonFixCount += qty;
      }
    }
    return buckets;
  }, [monthSlots]);

  const slotsByDate = useMemo(() => {
    const map: Record<string, SlotDTO[]> = {};
    for (const slot of monthSlots) {
      const label = formatIndianDate(slot.investmentDate);
      if (!map[label]) map[label] = [];
      map[label].push(slot);
    }
    return map;
  }, [monthSlots]);

  const sortedDateEntries = useMemo(
    () =>
      Object.entries(slotsByDate).sort(
        (a, b) =>
          new Date(b[1][0].investmentDate).getTime() -
          new Date(a[1][0].investmentDate).getTime()
      ),
    [slotsByDate]
  );

  if (months.length === 0) {
    return (
      <GlassCard style={styles.emptyCard}>
        <Calendar size={34} color={palette.outline} />
        <Text style={[styles.emptyText, { color: palette.onSurfaceVariant }]}>
          No trade data yet.
        </Text>
      </GlassCard>
    );
  }

  const totalInvested = monthSlots.reduce((s, sl) => s + sl.amount, 0);
  const totalReturn = monthSlots.reduce((s, sl) => s + sl.netReturnAmount, 0);
  const totalProfit = totalReturn - totalInvested;
  const fixSlots = monthSlots.filter((s) => s.type === "FIX");
  const nonFixSlots = monthSlots.filter((s) => s.type === "NON_FIX");

  const autoEarliestDate = monthSlots.length
    ? new Date(Math.min(...monthSlots.map((s) => new Date(s.investmentDate).getTime())))
    : null;
  const { month: autoMonth, year: autoYear } = selectedMonth
    ? getMonthLabel(selectedMonth)
    : { month: "-", year: "-" };

  const monthLabel = currentConfig?.monthLabel || autoMonth;
  const yearLabel = currentConfig?.yearLabel || autoYear;
  const earliestDate = currentConfig?.investmentDate
    ? new Date(currentConfig.investmentDate)
    : autoEarliestDate;
  const perSlotAmount = currentConfig?.perSlotAmount || 10000;

  const openEditModal = () => {
    setConfigError(null);
    setConfigForm({
      perSlotAmount: String(currentConfig?.perSlotAmount || 10000),
      investmentDate: currentConfig?.investmentDate
        ? currentConfig.investmentDate.split("T")[0]
        : "",
      monthLabel: currentConfig?.monthLabel || "",
      yearLabel: currentConfig?.yearLabel || "",
    });
    setIsEditingConfig(true);
  };

  const handleSaveConfig = () => {
    if (saveConfigMutation.isPending) return;
    const parsed = monthlyConfigFormSchema.safeParse(configForm);
    if (!parsed.success) {
      setConfigError(parsed.error.issues[0]?.message || "Invalid configuration.");
      return;
    }
    setConfigError(null);
    saveConfigMutation.mutate({
      monthKey: selectedMonth,
      perSlotAmount: parsed.data.perSlotAmount,
      investmentDate: parsed.data.investmentDate || null,
      monthLabel: parsed.data.monthLabel || null,
      yearLabel: parsed.data.yearLabel || null,
    });
  };

  return (
    <View style={styles.container}>
      {/* Month Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.monthPills}
      >
        {months.map((key) => {
          const { month, year } = getMonthLabel(key);
          const isActive = key === selectedMonth;
          return (
            <Pressable
              key={key}
              onPress={() => {
                haptics.selection();
                setSelectedMonthState(key);
              }}
              style={[
                styles.monthPill,
                {
                  backgroundColor: isActive
                    ? palette.primaryContainer
                    : palette.surfaceContainerHigh,
                  borderColor: isActive
                    ? palette.primaryContainer
                    : palette.glassBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.monthPillText,
                  { color: isActive ? palette.onPrimaryContainer : palette.onSurfaceVariant },
                ]}
              >
                {month.slice(0, 3)} {year}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Prospectus Header Card */}
      <GlassCard elevated accentStripe accentColor={palette.primary}>
        <View style={styles.reportTop}>
          <Text style={[styles.reportEyebrow, { color: palette.onSurfaceVariant }]}>
            FIX & NON-FIX TRADING · MONTHLY REPORT
          </Text>
          <PressableScale
            onPress={openEditModal}
            style={[
              styles.editBtn,
              {
                backgroundColor: palette.primaryGlow,
                borderColor: palette.primary,
              },
            ]}
          >
            <Edit3 size={12} color={palette.primary} />
            <Text style={[styles.editBtnText, { color: palette.primary }]}>Edit</Text>
          </PressableScale>
        </View>

        <View style={styles.reportGrid}>
          <View style={[styles.reportCell, { borderBottomColor: palette.glassBorder, borderBottomWidth: 1 }]}>
            <Text style={[styles.cellLabel, { color: palette.onSurfaceVariant }]}>MONTH</Text>
            <Text style={[styles.cellVal, { color: palette.onSurface }]}>{monthLabel}</Text>
          </View>
          <View style={[styles.reportCell, { borderBottomColor: palette.glassBorder, borderBottomWidth: 1 }]}>
            <Text style={[styles.cellLabel, { color: palette.onSurfaceVariant }]}>YEAR</Text>
            <Text style={[styles.cellVal, { color: palette.primary }]}>{yearLabel}</Text>
          </View>
          <View style={styles.reportCell}>
            <Text style={[styles.cellLabel, { color: palette.onSurfaceVariant }]}>
              INVESTMENT DATE
            </Text>
            <Text style={[styles.cellSubVal, { color: palette.onSurface }]}>
              {earliestDate ? formatIndianDate(earliestDate) : "—"}
            </Text>
          </View>
          <View style={styles.reportCell}>
            <Text style={[styles.cellLabel, { color: palette.onSurfaceVariant }]}>
              PER-SLOT AMOUNT
            </Text>
            <Text style={[styles.cellSubVal, { color: palette.secondary }]}>
              {formatCurrency(perSlotAmount)}
            </Text>
          </View>
        </View>
      </GlassCard>

      {/* Summary Pills */}
      <View style={styles.summaryRow}>
        <GlassCard style={styles.summaryCard}>
          <Text style={[styles.summaryLbl, { color: palette.onSurfaceVariant }]}>INVESTED</Text>
          <Text style={[styles.summaryVal, { color: palette.onSurface }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(totalInvested)}
          </Text>
        </GlassCard>
        <GlassCard style={styles.summaryCard}>
          <Text style={[styles.summaryLbl, { color: palette.onSurfaceVariant }]}>RETURN</Text>
          <Text style={[styles.summaryVal, { color: palette.secondary }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(totalReturn)}
          </Text>
        </GlassCard>
        <GlassCard style={[styles.summaryCard, { borderColor: palette.primary }]}>
          <Text style={[styles.summaryLbl, { color: palette.primary }]}>PROFIT</Text>
          <Text style={[styles.summaryVal, { color: palette.primary }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(totalProfit)}
          </Text>
        </GlassCard>
      </View>

      {/* Duration-wise Return Table */}
      <GlassCard noPadding>
        <View style={[styles.tableTop, { borderBottomColor: palette.glassBorder }]}>
          <TableProperties size={18} color={palette.primary} />
          <Text style={[styles.tableTopTitle, { color: palette.onSurface }]}>
            Duration-wise Return
          </Text>
          <Text style={[styles.tableTopSub, { color: palette.onSurfaceVariant }]}>
            DAYS → FIX / NON-FIX
          </Text>
        </View>

        <View
          style={[
            styles.durHead,
            {
              backgroundColor: palette.surfaceContainerLow,
              borderBottomColor: palette.glassBorder,
            },
          ]}
        >
          <Text style={[styles.durTh, styles.durColDays, { color: palette.onSurfaceVariant }]}>
            DURATION
          </Text>
          <Text style={[styles.durTh, styles.durColVal, { color: palette.onSurface }]}>
            FIX INVESTED
          </Text>
          <Text style={[styles.durTh, styles.durColVal, { color: palette.secondary }]}>
            NON-FIX
          </Text>
        </View>

        {([60, 90, 120] as const).map((days) => {
          const row = durationRows[days];
          const hasData = row.fixCount > 0 || row.nonFixCount > 0;
          return (
            <View
              key={days}
              style={[
                styles.durRow,
                {
                  borderBottomColor: palette.glassBorder,
                  opacity: hasData ? 1 : 0.45,
                },
              ]}
            >
              <View style={styles.durColDays}>
                <View style={styles.daysBadge}>
                  <Text style={[styles.daysNum, { color: palette.onSurface }]}>{days}</Text>
                  <Text style={[styles.daysUnit, { color: palette.onSurfaceVariant }]}>DAYS</Text>
                </View>
                <ArrowRight size={14} color={palette.primary} />
              </View>

              <View style={[styles.durColVal, styles.durCellBorder, { borderLeftColor: palette.glassBorder }]}>
                {row.fixCount > 0 ? (
                  <>
                    <Text style={[styles.durAmount, { color: palette.primary }]}>
                      {formatCurrency(row.fix)}
                    </Text>
                    <Text style={[styles.durSlots, { color: palette.onSurfaceVariant }]}>
                      {row.fixCount} slot{row.fixCount > 1 ? "s" : ""}
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.dash, { color: palette.outlineVariant }]}>— — —</Text>
                )}
              </View>

              <View style={[styles.durColVal, styles.durCellBorder, { borderLeftColor: palette.glassBorder }]}>
                {row.nonFixCount > 0 ? (
                  <>
                    <Text style={[styles.durAmount, { color: palette.secondary }]}>
                      {formatCurrency(row.nonFix)}
                    </Text>
                    <Text style={[styles.durSlots, { color: palette.onSurfaceVariant }]}>
                      {row.nonFixCount} slot{row.nonFixCount > 1 ? "s" : ""}
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.dash, { color: palette.outlineVariant }]}>— — —</Text>
                )}
              </View>
            </View>
          );
        })}

        <View style={[styles.durTotalRow, { backgroundColor: palette.surfaceContainerHigh }]}>
          <Text style={[styles.durTotalLbl, styles.durColDays, { color: palette.onSurface }]}>
            TOTAL
          </Text>
          <View style={[styles.durColVal, styles.durCellBorder, { borderLeftColor: palette.glassBorder }]}>
            <Text style={[styles.durAmount, { color: palette.primary }]}>
              {fixSlots.length > 0
                ? formatCurrency(fixSlots.reduce((s, sl) => s + sl.amount, 0))
                : "—"}
            </Text>
          </View>
          <View style={[styles.durColVal, styles.durCellBorder, { borderLeftColor: palette.glassBorder }]}>
            <Text style={[styles.durAmount, { color: palette.secondary }]}>
              {nonFixSlots.length > 0
                ? formatCurrency(nonFixSlots.reduce((s, sl) => s + sl.amount, 0))
                : "—"}
            </Text>
          </View>
        </View>
      </GlassCard>

      {/* Investments Timeline */}
      {monthSlots.length > 0 && (
        <View style={styles.timelineBlock}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionBar, { backgroundColor: palette.primary }]} />
            <Text style={[styles.sectionTitle, { color: palette.onSurface }]}>
              Investments Timeline ({monthSlots.length})
            </Text>
          </View>

          {sortedDateEntries.map(([dateLabel, dateSlots]) => (
            <View key={dateLabel} style={styles.dateGroup}>
              <View
                style={[
                  styles.dateChip,
                  {
                    backgroundColor: palette.surfaceContainerHigh,
                    borderColor: palette.glassBorder,
                  },
                ]}
              >
                <Calendar size={13} color={palette.primary} />
                <Text style={[styles.dateChipText, { color: palette.onSurfaceVariant }]}>
                  {dateLabel}
                </Text>
              </View>

              {dateSlots.map((slot) => {
                const days = getDurationDays(slot.investmentDate, slot.returnDate);
                const profit = slot.netReturnAmount - slot.amount;
                const qty = slot.quantity ?? 1;
                const isFix = slot.type === "FIX";

                return (
                  <PressableScale
                    key={slot.id}
                    onPress={() => navigation.navigate("SlotDetails", { id: slot.id })}
                  >
                    <GlassCard waveAccent>
                      <View style={styles.tlTop}>
                        <View style={styles.tlLeft}>
                          <View style={styles.tlNameRow}>
                            <Text style={[styles.tlName, { color: palette.onSurface }]}>
                              {slot.investorName}
                            </Text>
                            <Pressable
                              hitSlop={8}
                              onPress={() => navigation.navigate("EditSlot", { id: slot.id })}
                              style={[
                                styles.miniEditBtn,
                                {
                                  backgroundColor: palette.inputBg,
                                  borderColor: palette.glassBorder,
                                },
                              ]}
                            >
                              <Edit3 size={11} color={palette.onSurfaceVariant} />
                            </Pressable>
                          </View>
                          <Text style={[styles.tlReturnDate, { color: palette.onSurfaceVariant }]}>
                            Return on: {formatIndianDate(slot.returnDate)}
                          </Text>
                        </View>

                        <View style={styles.tlRight}>
                          <View
                            style={[
                              styles.tlBadge,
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
                                styles.tlBadgeText,
                                { color: isFix ? palette.primary : palette.secondary },
                              ]}
                            >
                              {isFix ? "FIX" : "NON-FIX"}
                            </Text>
                          </View>
                          <Text style={[styles.tlDays, { color: palette.outline }]}>
                            {days} DAYS{qty > 1 ? ` · ×${qty}` : ""}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.tlAmounts}>
                        <View style={[styles.tlBox, { backgroundColor: palette.inputBg }]}>
                          <Text style={[styles.tlBoxLbl, { color: palette.onSurfaceVariant }]}>
                            INVESTED
                          </Text>
                          <Text style={[styles.tlBoxVal, { color: palette.onSurface }]}>
                            {formatCurrency(slot.amount)}
                          </Text>
                        </View>
                        <View style={[styles.tlBox, { backgroundColor: palette.inputBg }]}>
                          <Text style={[styles.tlBoxLbl, { color: palette.onSurfaceVariant }]}>
                            RETURN
                          </Text>
                          <Text
                            style={[
                              styles.tlBoxVal,
                              { color: isFix ? palette.primary : palette.secondary },
                            ]}
                          >
                            {formatCurrency(slot.netReturnAmount)}
                          </Text>
                        </View>
                        <View style={[styles.tlBox, { backgroundColor: palette.inputBg }]}>
                          <Text style={[styles.tlBoxLbl, { color: palette.onSurfaceVariant }]}>
                            PROFIT
                          </Text>
                          <Text style={[styles.tlBoxVal, { color: palette.primary }]}>
                            {formatCurrency(profit)}
                          </Text>
                        </View>
                      </View>
                    </GlassCard>
                  </PressableScale>
                );
              })}
            </View>
          ))}
        </View>
      )}

      {/* Important Notes */}
      <GlassCard waveAccent style={styles.notesCard}>
        <View style={styles.notesHead}>
          <Info size={18} color={palette.primary} />
          <Text style={[styles.notesTitle, { color: palette.onSurface }]}>
            Important Points
          </Text>
        </View>
        {[
          { Icon: Lock, text: "The fix slot profit will be same, as it came." },
          { Icon: TrendingUp, text: "Non-fix Slot is not fixed, it depends on market." },
          {
            Icon: Ticket,
            text: "Booking amount for Fix → ₹370 per slot · Non-Fix → ₹500 per slot.",
          },
          { Icon: Receipt, text: "TDS for Fix → ₹170 · TDS for Non-Fix → ₹270." },
          { Icon: ShieldCheck, text: "Your amount is secure with us." },
        ].map(({ Icon, text }, idx) => (
          <View key={idx} style={styles.noteRow}>
            <Icon size={15} color={palette.primary} />
            <Text style={[styles.noteText, { color: palette.onSurface }]}>{text}</Text>
          </View>
        ))}
      </GlassCard>

      {/* Edit Config Modal */}
      <Modal
        visible={isEditingConfig}
        transparent
        animationType="fade"
        onRequestClose={() => setIsEditingConfig(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <ScrollView
            ref={modalScrollRef}
            onScroll={handleModalScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.modalScrollContent,
              modalKbOpen && { paddingBottom: modalKbHeight + Spacing.xxxl },
            ]}
          >
          <GlassCard elevated style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: palette.onSurface }]}>
                Edit Overview ({selectedMonth})
              </Text>
              <Pressable hitSlop={8} onPress={() => setIsEditingConfig(false)}>
                <X size={20} color={palette.onSurfaceVariant} />
              </Pressable>
            </View>

            {configError && (
              <Text style={[styles.modalErr, { color: palette.error }]}>{configError}</Text>
            )}

            <View ref={perSlotRef} style={styles.mField}>
              <Text style={[styles.mLabel, { color: palette.onSurfaceVariant }]}>
                PER-SLOT AMOUNT (₹)
              </Text>
              <TextInput
                value={configForm.perSlotAmount}
                onFocus={() => focusModalField(perSlotRef)}
                onChangeText={(t) => setConfigForm((p) => ({ ...p, perSlotAmount: t }))}
                keyboardType="numeric"
                style={[
                  styles.mInput,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.inputBorder,
                    color: palette.onSurface,
                  },
                ]}
              />
            </View>

            <View style={styles.mField}>
              <View style={styles.mDateHeader}>
                <Text style={[styles.mLabel, { color: palette.onSurfaceVariant }]}>
                  INVESTMENT DATE (OVERRIDE)
                </Text>
                {!!configForm.investmentDate && (
                  <Pressable
                    onPress={() => setConfigForm((p) => ({ ...p, investmentDate: "" }))}
                  >
                    <Text style={[styles.clearText, { color: palette.primary }]}>Clear</Text>
                  </Pressable>
                )}
              </View>
              <Pressable
                onPress={() => setShowDatePicker(true)}
                style={[
                  styles.mInput,
                  styles.mDateBtn,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.inputBorder,
                  },
                ]}
              >
                <Calendar size={16} color={palette.outline} />
                <Text
                  style={{
                    color: configForm.investmentDate ? palette.onSurface : palette.outline,
                    fontFamily: FontFamily.dmMedium,
                    fontSize: 13,
                  }}
                >
                  {configForm.investmentDate || "Auto-calculate from slots"}
                </Text>
              </Pressable>

              {showDatePicker && (
                <DateTimePicker
                  value={new Date(configForm.investmentDate || Date.now())}
                  mode="date"
                  display={Platform.OS === "ios" ? "inline" : "default"}
                  onChange={(e: DateTimePickerEvent, d?: Date) => {
                    if (Platform.OS === "android") setShowDatePicker(false);
                    if (e.type !== "dismissed" && d) {
                      setConfigForm((p) => ({
                        ...p,
                        investmentDate: d.toISOString().split("T")[0],
                      }));
                    }
                  }}
                />
              )}
            </View>

            <View style={styles.mRow}>
              <View ref={monthLabelRef} style={[styles.mField, { flex: 1 }]}>
                <Text style={[styles.mLabel, { color: palette.onSurfaceVariant }]}>
                  MONTH LABEL
                </Text>
                <TextInput
                  value={configForm.monthLabel}
                  onFocus={() => focusModalField(monthLabelRef)}
                  onChangeText={(t) => setConfigForm((p) => ({ ...p, monthLabel: t }))}
                  placeholder="e.g. May"
                  placeholderTextColor={palette.outline}
                  style={[
                    styles.mInput,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: palette.inputBorder,
                      color: palette.onSurface,
                    },
                  ]}
                />
              </View>
              <View ref={yearLabelRef} style={[styles.mField, { flex: 1 }]}>
                <Text style={[styles.mLabel, { color: palette.onSurfaceVariant }]}>
                  YEAR LABEL
                </Text>
                <TextInput
                  value={configForm.yearLabel}
                  onFocus={() => focusModalField(yearLabelRef)}
                  onChangeText={(t) => setConfigForm((p) => ({ ...p, yearLabel: t }))}
                  placeholder="e.g. 2026"
                  placeholderTextColor={palette.outline}
                  style={[
                    styles.mInput,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: palette.inputBorder,
                      color: palette.onSurface,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.mActions}>
              <PressableScale
                onPress={() => setIsEditingConfig(false)}
                style={[styles.mCancelBtn, { borderColor: palette.outlineVariant }]}
              >
                <Text style={[styles.mCancelText, { color: palette.onSurface }]}>Cancel</Text>
              </PressableScale>
              <PressableScale
                onPress={handleSaveConfig}
                disabled={saveConfigMutation.isPending}
                style={[styles.mSaveBtn, { backgroundColor: palette.primaryContainer }]}
              >
                {saveConfigMutation.isPending ? (
                  <ActivityIndicator color={palette.onPrimaryContainer} />
                ) : (
                  <Text style={[styles.mSaveText, { color: palette.onPrimaryContainer }]}>
                    Save Config
                  </Text>
                )}
              </PressableScale>
            </View>
          </GlassCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  container: { gap: Spacing.lg },
  emptyCard: { alignItems: "center", paddingVertical: Spacing.xxxl, gap: Spacing.sm },
  emptyText: { fontFamily: FontFamily.dmMedium, fontSize: 13 },
  monthPills: { gap: Spacing.sm, paddingRight: Spacing.lg },
  monthPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  monthPillText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  reportTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  reportEyebrow: {
    fontFamily: FontFamily.dmBold,
    fontSize: 9,
    letterSpacing: 1.4,
    flex: 1,
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  editBtnText: { fontFamily: FontFamily.dmBold, fontSize: 10 },
  reportGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: Spacing.md,
  },
  reportCell: { width: "47%", paddingBottom: Spacing.sm, gap: 3 },
  cellLabel: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.8 },
  cellVal: { fontFamily: FontFamily.soraBold, fontSize: 16 },
  cellSubVal: { fontFamily: FontFamily.soraSemiBold, fontSize: 13 },
  summaryRow: { flexDirection: "row", gap: Spacing.sm },
  summaryCard: { flex: 1, alignItems: "center", paddingVertical: Spacing.md, gap: 4 },
  summaryLbl: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.7 },
  summaryVal: { fontFamily: FontFamily.soraExtraBold, fontSize: 14 },
  tableTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderBottomWidth: 1,
  },
  tableTopTitle: { fontFamily: FontFamily.soraBold, fontSize: 14, flex: 1 },
  tableTopSub: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.6 },
  durHead: { flexDirection: "row", paddingVertical: 10, borderBottomWidth: 1 },
  durTh: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.7, textAlign: "center" },
  durColDays: { width: 92, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 8 },
  durColVal: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  durRow: { flexDirection: "row", paddingVertical: 14, borderBottomWidth: 1 },
  daysBadge: { alignItems: "center" },
  daysNum: { fontFamily: FontFamily.soraExtraBold, fontSize: 16 },
  daysUnit: { fontFamily: FontFamily.dmBold, fontSize: 8 },
  durCellBorder: { borderLeftWidth: 1 },
  durAmount: { fontFamily: FontFamily.soraExtraBold, fontSize: 13 },
  durSlots: { fontFamily: FontFamily.dmRegular, fontSize: 10, marginTop: 2 },
  dash: { fontFamily: FontFamily.dmMedium, fontSize: 11 },
  durTotalRow: { flexDirection: "row", paddingVertical: 12 },
  durTotalLbl: { fontFamily: FontFamily.dmBold, fontSize: 10, letterSpacing: 0.8, textAlign: "center" },
  timelineBlock: { gap: Spacing.md },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  sectionBar: { width: 4, height: 18, borderRadius: 2 },
  sectionTitle: { fontFamily: FontFamily.soraBold, fontSize: 14 },
  dateGroup: { gap: Spacing.sm },
  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  dateChipText: { fontFamily: FontFamily.soraBold, fontSize: 11 },
  tlTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  tlLeft: { flex: 1, gap: 3 },
  tlNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  tlName: { fontFamily: FontFamily.soraBold, fontSize: 14 },
  miniEditBtn: {
    padding: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  tlReturnDate: { fontFamily: FontFamily.dmRegular, fontSize: 11 },
  tlRight: { alignItems: "flex-end", gap: 4 },
  tlBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full, borderWidth: 1 },
  tlBadgeText: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.6 },
  tlDays: { fontFamily: FontFamily.dmBold, fontSize: 9, letterSpacing: 0.6 },
  tlAmounts: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.md },
  tlBox: { flex: 1, borderRadius: Radius.md, padding: 8, alignItems: "center" },
  tlBoxLbl: { fontFamily: FontFamily.dmBold, fontSize: 9 },
  tlBoxVal: { fontFamily: FontFamily.soraBold, fontSize: 12, marginTop: 2 },
  notesCard: { gap: Spacing.md },
  notesHead: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  notesTitle: { fontFamily: FontFamily.soraBold, fontSize: 14 },
  noteRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.sm },
  noteText: { fontFamily: FontFamily.dmRegular, fontSize: 12, flex: 1, lineHeight: 18 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
  },
  modalScrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  modalCard: { width: "100%", maxWidth: 360, gap: Spacing.md },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontFamily: FontFamily.soraBold, fontSize: 15 },
  modalErr: { fontFamily: FontFamily.dmMedium, fontSize: 12 },
  mField: { gap: 5 },
  mDateHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  clearText: { fontFamily: FontFamily.dmBold, fontSize: 11 },
  mLabel: { fontFamily: FontFamily.dmBold, fontSize: 10, letterSpacing: 0.7 },
  mInput: {
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    fontFamily: FontFamily.dmMedium,
    fontSize: 13,
  },
  mDateBtn: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  mRow: { flexDirection: "row", gap: Spacing.md },
  mActions: { flexDirection: "row", gap: Spacing.md, marginTop: Spacing.xs },
  mCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mCancelText: { fontFamily: FontFamily.dmBold, fontSize: 12, textTransform: "uppercase" },
  mSaveBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  mSaveText: { fontFamily: FontFamily.dmBold, fontSize: 12, textTransform: "uppercase" },
});
