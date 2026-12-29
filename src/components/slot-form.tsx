import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useNavigation } from "@react-navigation/native";
import { haptics } from "@/utils/haptics";
import {
  ArrowLeft,
  Calendar,
  Layers,
  Phone,
  Save,
  User,
} from "lucide-react-native";
import { AnimatedSegmentedControl } from "@/components/animated-segmented-control";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { GlassCard } from "@/components/glass-card";
import { PressableScale } from "@/components/pressable-scale";
import { useKeyboardScroll } from "@/hooks/use-keyboard-scroll";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import type { SlotStatus, SlotType } from "@/types/api";
import { formatCurrency, getExpectedFees } from "@/utils/finance";
import { slotFormSchema } from "@/validators/schemas";

export interface SlotFormSubmitData {
  type: SlotType;
  quantity: number;
  investorName: string;
  mobileNo: string;
  investmentDate: string;
  returnDate: string;
  amount: number;
  returnAmount: number;
  status?: SlotStatus;
}

interface SlotFormProps {
  isEditing?: boolean;
  initialData?: {
    id: string;
    type: SlotType;
    quantity: number;
    investorName: string;
    mobileNo: string;
    investmentDate: string;
    returnDate: string;
    amount: number;
    returnAmount: number;
    status: SlotStatus;
  };
  onSubmit: (payload: SlotFormSubmitData) => Promise<void>;
  isPending: boolean;
  serverError: string | null;
}

function toIsoDateInput(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export function SlotForm({
  isEditing = false,
  initialData,
  onSubmit,
  isPending,
  serverError,
}: SlotFormProps) {
  const navigation = useNavigation();
  const { palette } = useAppTheme();
  const { formMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const { scrollRef, keyboardHeight, isKeyboardOpen, handleScroll, focusField } =
    useKeyboardScroll(insets.top + 110);

  const nameGroupRef = useRef<View | null>(null);
  const mobileGroupRef = useRef<View | null>(null);
  const qtyGroupRef = useRef<View | null>(null);
  const amountGroupRef = useRef<View | null>(null);
  const returnGroupRef = useRef<View | null>(null);

  const initialQty = initialData?.quantity ?? 1;
  const [type, setType] = useState<SlotType>(initialData?.type ?? "FIX");
  const [quantity, setQuantity] = useState<string>(String(initialQty));
  const [investorName, setInvestorName] = useState(initialData?.investorName ?? "");
  const [mobileNo, setMobileNo] = useState(initialData?.mobileNo ?? "");
  const [investmentDate, setInvestmentDate] = useState(
    toIsoDateInput(initialData?.investmentDate) || new Date().toISOString().split("T")[0]
  );
  const [returnDate, setReturnDate] = useState(
    toIsoDateInput(initialData?.returnDate) || ""
  );
  const [perSlotAmount, setPerSlotAmount] = useState<string>(
    initialData?.amount ? String(initialData.amount / initialQty) : ""
  );
  const [perSlotReturn, setPerSlotReturn] = useState<string>(
    initialData?.returnAmount ? String(initialData.returnAmount / initialQty) : ""
  );
  const [status, setStatus] = useState<SlotStatus>(initialData?.status ?? "ACTIVE");

  const [activeDatePicker, setActiveDatePicker] = useState<"inv" | "ret" | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  const parsedPerAmount = parseFloat(perSlotAmount);
  const parsedPerReturn = parseFloat(perSlotReturn);
  const hasNumbers =
    !Number.isNaN(parsedPerAmount) &&
    parsedPerAmount > 0 &&
    !Number.isNaN(parsedPerReturn) &&
    parsedPerReturn > 0;

  const profitPerSlot = hasNumbers ? parsedPerReturn - parsedPerAmount : 0;
  const roi = hasNumbers ? (profitPerSlot / parsedPerAmount) * 100 : 0;
  const totalProfit = profitPerSlot * qty;
  const { expectedTds, expectedBooking } = getExpectedFees(type, qty);

  const handleDateChange = (
    target: "inv" | "ret",
    event: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    if (Platform.OS === "android") {
      setActiveDatePicker(null);
    }
    if (event.type === "dismissed" || !selectedDate) return;
    const iso = selectedDate.toISOString().split("T")[0];
    if (target === "inv") {
      setInvestmentDate(iso);
      setErrors((p) => ({ ...p, investmentDate: "" }));
    } else {
      setReturnDate(iso);
      setErrors((p) => ({ ...p, returnDate: "" }));
    }
  };

  const handleFormSubmit = async () => {
    if (isPending) return;

    const parsed = slotFormSchema.safeParse({
      type,
      investorName,
      mobileNo,
      investmentDate,
      returnDate,
      quantity,
      perSlotAmount,
      perSlotReturn,
      status: isEditing ? status : undefined,
    });

    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErr[key]) nextErr[key] = issue.message;
      }
      setErrors(nextErr);
      haptics.error();
      return;
    }

    setErrors({});
    const valid = parsed.data;
    await onSubmit({
      type: valid.type,
      quantity: valid.quantity,
      investorName: valid.investorName,
      mobileNo: valid.mobileNo,
      investmentDate: valid.investmentDate,
      returnDate: valid.returnDate,
      amount: valid.perSlotAmount * valid.quantity,
      returnAmount: valid.perSlotReturn * valid.quantity,
      ...(isEditing ? { status: valid.status } : {}),
    });
  };

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.centeredShell, { maxWidth: formMaxWidth }]}>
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
          <View>
            <Text style={[styles.headerTitle, { color: palette.onSurface }]}>
              {isEditing ? "Edit Investment Slot" : "Add Investment Slot"}
            </Text>
            <Text style={[styles.headerSub, { color: palette.onSurfaceVariant }]}>
              Automatic return & fee calculation
            </Text>
          </View>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            ref={scrollRef}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.scroll,
              {
                paddingBottom: isKeyboardOpen
                  ? keyboardHeight + 140
                  : insets.bottom + 110,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >
            {serverError && (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: palette.errorContainer,
                    borderColor: palette.error,
                  },
                ]}
              >
                <Text style={[styles.errorBannerText, { color: palette.onErrorContainer }]}>
                  {serverError}
                </Text>
              </View>
            )}

            {/* Slot Type Animated Segmented Toggle */}
            <View style={styles.block}>
              <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                SLOT TYPE
              </Text>
              <AnimatedSegmentedControl
                value={type}
                onChange={setType}
                pillRadius={Radius.xl}
                options={[
                  { key: "FIX", label: "FIX" },
                  { key: "NON_FIX", label: "NON-FIX" },
                ]}
              />
            </View>

            <GlassCard style={styles.formCard}>
              {/* Investor Name */}
              <View ref={nameGroupRef} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                  INVESTOR NAME
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: errors.investorName ? palette.error : palette.inputBorder,
                    },
                  ]}
                >
                  <User size={18} color={palette.outline} />
                  <TextInput
                    value={investorName}
                    onFocus={() => focusField(nameGroupRef)}
                    onChangeText={(t) => {
                      setInvestorName(t);
                      if (errors.investorName) setErrors((p) => ({ ...p, investorName: "" }));
                    }}
                    placeholder="Enter name"
                    placeholderTextColor={palette.outline}
                    style={[styles.input, { color: palette.onSurface }]}
                  />
                </View>
                {!!errors.investorName && (
                  <Text style={[styles.errText, { color: palette.error }]}>
                    {errors.investorName}
                  </Text>
                )}
              </View>

              {/* Mobile Number */}
              <View ref={mobileGroupRef} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                  MOBILE NUMBER
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: errors.mobileNo ? palette.error : palette.inputBorder,
                    },
                  ]}
                >
                  <Phone size={18} color={palette.outline} />
                  <TextInput
                    value={mobileNo}
                    onFocus={() => focusField(mobileGroupRef)}
                    onChangeText={(t) => {
                      setMobileNo(t);
                      if (errors.mobileNo) setErrors((p) => ({ ...p, mobileNo: "" }));
                    }}
                    placeholder="10-digit mobile number"
                    placeholderTextColor={palette.outline}
                    keyboardType="phone-pad"
                    maxLength={12}
                    style={[styles.input, { color: palette.onSurface }]}
                  />
                </View>
                {!!errors.mobileNo && (
                  <Text style={[styles.errText, { color: palette.error }]}>
                    {errors.mobileNo}
                  </Text>
                )}
              </View>

              {/* Dates Row */}
              <View style={styles.dateGrid}>
                <View style={[styles.fieldGroup, styles.half]}>
                  <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                    INV. DATE
                  </Text>
                  <Pressable
                    onPress={() => setActiveDatePicker("inv")}
                    style={[
                      styles.dateBtn,
                      {
                        backgroundColor: palette.inputBg,
                        borderColor: errors.investmentDate
                          ? palette.error
                          : palette.inputBorder,
                      },
                    ]}
                  >
                    <Calendar size={16} color={palette.outline} />
                    <Text style={[styles.dateBtnText, { color: palette.onSurface }]}>
                      {investmentDate || "Select date"}
                    </Text>
                  </Pressable>
                  {!!errors.investmentDate && (
                    <Text style={[styles.errText, { color: palette.error }]}>
                      {errors.investmentDate}
                    </Text>
                  )}
                </View>

                <View style={[styles.fieldGroup, styles.half]}>
                  <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                    RETURN DATE
                  </Text>
                  <Pressable
                    onPress={() => setActiveDatePicker("ret")}
                    style={[
                      styles.dateBtn,
                      {
                        backgroundColor: palette.inputBg,
                        borderColor: errors.returnDate
                          ? palette.error
                          : palette.inputBorder,
                      },
                    ]}
                  >
                    <Calendar size={16} color={palette.outline} />
                    <Text
                      style={[
                        styles.dateBtnText,
                        { color: returnDate ? palette.onSurface : palette.outline },
                      ]}
                    >
                      {returnDate || "Select date"}
                    </Text>
                  </Pressable>
                  {!!errors.returnDate && (
                    <Text style={[styles.errText, { color: palette.error }]}>
                      {errors.returnDate}
                    </Text>
                  )}
                </View>
              </View>

              {activeDatePicker && (
                <DateTimePicker
                  value={
                    activeDatePicker === "inv"
                      ? new Date(investmentDate || Date.now())
                      : new Date(returnDate || investmentDate || Date.now())
                  }
                  mode="date"
                  display={Platform.OS === "ios" ? "inline" : "default"}
                  onChange={(e, d) => handleDateChange(activeDatePicker, e, d)}
                />
              )}

              {/* Quantity */}
              <View ref={qtyGroupRef} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                  NUMBER OF SLOTS
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: errors.quantity ? palette.error : palette.inputBorder,
                    },
                  ]}
                >
                  <Layers size={18} color={palette.outline} />
                  <TextInput
                    value={quantity}
                    onFocus={() => focusField(qtyGroupRef)}
                    onChangeText={(t) => {
                      setQuantity(t);
                      if (errors.quantity) setErrors((p) => ({ ...p, quantity: "" }));
                    }}
                    placeholder="1"
                    placeholderTextColor={palette.outline}
                    keyboardType="number-pad"
                    style={[styles.inputBold, { color: palette.onSurface }]}
                  />
                </View>
                {!!errors.quantity && (
                  <Text style={[styles.errText, { color: palette.error }]}>
                    {errors.quantity}
                  </Text>
                )}
              </View>

              {/* Investment per slot */}
              <View ref={amountGroupRef} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                  INVESTMENT PER SLOT (₹)
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: errors.perSlotAmount
                        ? palette.error
                        : palette.inputBorder,
                    },
                  ]}
                >
                  <Text style={[styles.rupee, { color: palette.primary }]}>₹</Text>
                  <TextInput
                    value={perSlotAmount}
                    onFocus={() => focusField(amountGroupRef)}
                    onChangeText={(t) => {
                      setPerSlotAmount(t);
                      if (errors.perSlotAmount) setErrors((p) => ({ ...p, perSlotAmount: "" }));
                    }}
                    placeholder="10000"
                    placeholderTextColor={palette.outline}
                    keyboardType="numeric"
                    style={[styles.inputBold, { color: palette.onSurface }]}
                  />
                </View>
                {!!errors.perSlotAmount && (
                  <Text style={[styles.errText, { color: palette.error }]}>
                    {errors.perSlotAmount}
                  </Text>
                )}
                {!Number.isNaN(parsedPerAmount) && parsedPerAmount > 0 && qty > 1 && (
                  <Text style={[styles.calcHint, { color: palette.onSurfaceVariant }]}>
                    Total:{" "}
                    <Text style={{ color: palette.primary, fontFamily: FontFamily.dmBold }}>
                      {formatCurrency(parsedPerAmount * qty)}
                    </Text>{" "}
                    ({qty} slots)
                  </Text>
                )}
              </View>

              {/* Expected return per slot */}
              <View ref={returnGroupRef} style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                  EXPECTED RETURN PER SLOT (₹)
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: errors.perSlotReturn
                        ? palette.error
                        : palette.inputBorder,
                    },
                  ]}
                >
                  <Text style={[styles.rupee, { color: palette.secondary }]}>₹</Text>
                  <TextInput
                    value={perSlotReturn}
                    onFocus={() => focusField(returnGroupRef)}
                    onChangeText={(t) => {
                      setPerSlotReturn(t);
                      if (errors.perSlotReturn) setErrors((p) => ({ ...p, perSlotReturn: "" }));
                    }}
                    placeholder="13000"
                    placeholderTextColor={palette.outline}
                    keyboardType="numeric"
                    style={[styles.inputBold, { color: palette.onSurface }]}
                  />
                </View>
                {!!errors.perSlotReturn && (
                  <Text style={[styles.errText, { color: palette.error }]}>
                    {errors.perSlotReturn}
                  </Text>
                )}
                {!Number.isNaN(parsedPerReturn) && parsedPerReturn > 0 && qty > 1 && (
                  <Text style={[styles.calcHint, { color: palette.onSurfaceVariant }]}>
                    Total:{" "}
                    <Text style={{ color: palette.secondary, fontFamily: FontFamily.dmBold }}>
                      {formatCurrency(parsedPerReturn * qty)}
                    </Text>{" "}
                    ({qty} slots)
                  </Text>
                )}
              </View>

              {/* Status selector on edit */}
              {isEditing && (
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                    STATUS
                  </Text>
                  <AnimatedSegmentedControl
                    value={status}
                    onChange={setStatus}
                    pillRadius={Radius.lg}
                    compact
                    options={[
                      { key: "ACTIVE", label: "ACTIVE" },
                      { key: "COMPLETED", label: "COMPLETED" },
                      { key: "OVERDUE", label: "OVERDUE" },
                    ]}
                  />
                </View>
              )}
            </GlassCard>

            {/* Return Summary Card */}
            {profitPerSlot > 0 && (
              <GlassCard elevated accentStripe accentColor={palette.primary}>
                <Text style={[styles.summaryTitle, { color: palette.onSurface }]}>
                  Return Summary
                </Text>
                <View style={styles.summaryRows}>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.sLabel, { color: palette.onSurfaceVariant }]}>
                      Profit per Slot:
                    </Text>
                    <Text style={[styles.sVal, { color: palette.primary }]}>
                      {formatCurrency(profitPerSlot)}
                    </Text>
                  </View>
                  {qty > 1 && (
                    <View style={styles.summaryRow}>
                      <Text style={[styles.sLabel, { color: palette.onSurfaceVariant }]}>
                        Total Profit ({qty} slots):
                      </Text>
                      <Text style={[styles.sVal, { color: palette.primary }]}>
                        {formatCurrency(totalProfit)}
                      </Text>
                    </View>
                  )}
                  <View style={styles.summaryRow}>
                    <Text style={[styles.sLabel, { color: palette.onSurfaceVariant }]}>
                      Projected ROI:
                    </Text>
                    <Text style={[styles.sVal, { color: palette.secondary }]}>
                      {roi.toFixed(1)}%
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.sLabel, { color: palette.onSurfaceVariant }]}>
                      TDS ({qty > 1 ? "total" : "expected"}):
                    </Text>
                    <Text style={[styles.sVal, { color: palette.onSurface }]}>
                      {formatCurrency(expectedTds)}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.sLabel, { color: palette.onSurfaceVariant }]}>
                      Booking Fee ({qty > 1 ? "total" : "expected"}):
                    </Text>
                    <Text style={[styles.sVal, { color: palette.onSurface }]}>
                      {formatCurrency(expectedBooking)}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: palette.surfaceContainerHighest },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: palette.primaryContainer,
                        width: `${Math.min(100, Math.max(8, roi))}%`,
                      },
                    ]}
                  />
                </View>
              </GlassCard>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
        </View>

        {!isKeyboardOpen && (
          <View
            style={[
              styles.stickyFooter,
              {
                paddingBottom: Math.max(insets.bottom, Spacing.lg),
                backgroundColor: palette.background,
                borderTopColor: palette.glassBorder,
              },
            ]}
          >
            <PressableScale
              haptic
              disabled={isPending}
              onPress={handleFormSubmit}
              style={[
                styles.saveBtn,
                {
                  maxWidth: formMaxWidth - Spacing.lg * 2,
                  alignSelf: "center",
                  width: "100%",
                  backgroundColor: palette.primaryContainer,
                  opacity: isPending ? 0.75 : 1,
                  boxShadow: `0 8px 24px ${palette.primaryGlow}`,
                },
              ]}
            >
              {isPending ? (
                <ActivityIndicator color={palette.onPrimaryContainer} />
              ) : (
                <>
                  <Save size={18} color={palette.onPrimaryContainer} />
                  <Text style={[styles.saveBtnText, { color: palette.onPrimaryContainer }]}>
                    Save Investment Slot
                  </Text>
                </>
              )}
            </PressableScale>
          </View>
        )}
      </SafeAreaView>
    </AtmosphericBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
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
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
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
  scroll: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  errorBanner: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  errorBannerText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 13,
  },
  block: {
    gap: Spacing.sm,
  },
  segmentWrap: {
    flexDirection: "row",
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.lg,
    alignItems: "center",
  },
  segmentText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    letterSpacing: 0.8,
  },
  formCard: {
    gap: Spacing.lg,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 1,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 50,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.dmRegular,
    fontSize: 14,
    paddingVertical: 0,
  },
  inputBold: {
    flex: 1,
    fontFamily: FontFamily.soraBold,
    fontSize: 15,
    paddingVertical: 0,
  },
  rupee: {
    fontFamily: FontFamily.soraBold,
    fontSize: 16,
  },
  dateGrid: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  half: {
    flex: 1,
  },
  dateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 50,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  dateBtnText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 13,
  },
  errText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 11,
    marginLeft: 2,
  },
  calcHint: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 11,
    marginLeft: 2,
  },
  statusPills: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: "center",
  },
  statusChipText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  summaryTitle: {
    fontFamily: FontFamily.soraBold,
    fontSize: 13,
    marginBottom: Spacing.sm,
  },
  summaryRows: {
    gap: 6,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sLabel: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 12,
  },
  sVal: {
    fontFamily: FontFamily.soraBold,
    fontSize: 13,
  },
  progressTrack: {
    marginTop: Spacing.md,
    height: 5,
    borderRadius: Radius.full,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: Radius.full,
  },
  stickyFooter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
  },
  saveBtn: {
    height: 54,
    borderRadius: Radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  saveBtnText: {
    fontFamily: FontFamily.soraBold,
    fontSize: 15,
  },
});
