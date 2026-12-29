import type { PaymentDTO, SlotDTO, SlotType } from "@/types/api";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactCurrency(val: number): string {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${val}`;
}

export function formatChartAxisCurrency(val: number): string {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(0)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
  return `₹${Math.round(val)}`;
}

export function formatDate(dateStr: string | Date): string {
  const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatIndianDate(dateStr: string | Date): string {
  const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getExpectedFees(type: SlotType, quantity = 1) {
  const perSlotTds = type === "FIX" ? 170 : 270;
  const perSlotBooking = type === "FIX" ? 370 : 500;
  const qty = Math.max(1, quantity);
  return {
    perSlotTds,
    perSlotBooking,
    expectedTds: perSlotTds * qty,
    expectedBooking: perSlotBooking * qty,
  };
}

export function getSlotPaymentSummary(slotId: string, payments: PaymentDTO[]) {
  let tds = 0;
  let booking = 0;
  for (const p of payments) {
    if (p.slotId !== slotId) continue;
    if (p.type === "TDS") tds += p.amount;
    else if (p.type === "BOOKING") booking += p.amount;
  }
  return { tds, booking };
}

export function getDaysLeftText(returnDateStr: string, status: SlotDTO["status"]): string {
  if (status === "COMPLETED") return "Completed";

  const clientToday = new Date();
  clientToday.setHours(0, 0, 0, 0);
  const clientReturnDate = new Date(returnDateStr);
  clientReturnDate.setHours(0, 0, 0, 0);

  const diffTime = clientReturnDate.getTime() - clientToday.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays > 0) {
    return `${diffDays} Day${diffDays > 1 ? "s" : ""} Left`;
  }
  if (diffDays === 0) {
    return "Due Today";
  }
  const abs = Math.abs(diffDays);
  return `Overdue by ${abs} Day${abs > 1 ? "s" : ""}`;
}

export function isReturnDatePassedOrToday(returnDateStr: string): boolean {
  const clientToday = new Date();
  clientToday.setHours(0, 0, 0, 0);
  const clientReturnDate = new Date(returnDateStr);
  clientReturnDate.setHours(0, 0, 0, 0);
  return clientReturnDate <= clientToday;
}

export function getGreetingIST(): string {
  const nowUTC = Date.now();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const hourIST = new Date(nowUTC + istOffset).getUTCHours();
  return hourIST < 12 ? "Good Morning" : hourIST < 17 ? "Good Afternoon" : "Good Evening";
}

export interface CapitalFlowPoint {
  label: string;
  date: Date;
  invested: number;
  returns: number;
}

export function computeCapitalFlowTimeline(
  slots: Pick<SlotDTO, "investmentDate" | "returnDate" | "amount" | "netReturnAmount">[]
): CapitalFlowPoint[] {
  if (slots.length === 0) return [];

  const sorted = [...slots].sort(
    (a, b) => new Date(a.investmentDate).getTime() - new Date(b.investmentDate).getTime()
  );

  const padBefore = 6 * 30 * 24 * 60 * 60 * 1000;
  const padAfter = 4 * 30 * 24 * 60 * 60 * 1000;

  const minTime = new Date(sorted[0].investmentDate).getTime() - padBefore;
  const maxTime = Math.max(...slots.map((s) => new Date(s.investmentDate).getTime())) + padAfter;

  const minDate = new Date(minTime);
  minDate.setDate(1);
  const maxDate = new Date(maxTime);
  maxDate.setDate(1);

  const timeline: CapitalFlowPoint[] = [];
  const current = new Date(minDate);

  while (current <= maxDate) {
    const label = current.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    timeline.push({
      label,
      date: new Date(current),
      invested: 0,
      returns: 0,
    });
    current.setMonth(current.getMonth() + 1);
  }

  for (const item of timeline) {
    const startOfMonth = new Date(item.date);
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const endOfMonth = new Date(item.date);
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);
    endOfMonth.setDate(0);
    endOfMonth.setHours(23, 59, 59, 999);

    const monthlySlots = slots.filter((s) => {
      const d = new Date(s.investmentDate);
      return d >= startOfMonth && d <= endOfMonth;
    });

    item.invested = monthlySlots.reduce((sum, s) => sum + s.amount, 0);
    item.returns = monthlySlots.reduce((sum, s) => sum + s.netReturnAmount, 0);
  }

  return timeline;
}

export interface MonthlyBreakdownRow {
  monthIndex: number;
  monthLabel: string;
  opening: number;
  interest: number;
  closing: number;
  yieldPercent: number;
}

function createSeededRng(seedStr: string) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return () => {
    const x = Math.sin(hash++) * 10000;
    return x - Math.floor(x);
  };
}

export function computeMonthlyReturnsBreakdown(
  slotId: string,
  amount: number,
  returnAmount: number,
  investmentDate: string,
  returnDate: string
): MonthlyBreakdownRow[] {
  const start = new Date(investmentDate);
  const returnEnd = new Date(returnDate);
  const today = new Date();
  const end = returnEnd < today ? returnEnd : today;

  const totalMonthCount =
    (returnEnd.getFullYear() - start.getFullYear()) * 12 +
    (returnEnd.getMonth() - start.getMonth());
  const fullMonths = Math.max(1, totalMonthCount);

  let visibleMonthCount =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());
  if (visibleMonthCount < 1) visibleMonthCount = 1;

  const totalProfit = returnAmount - amount;
  const rng = createSeededRng(slotId);

  const weights: number[] = [];
  let sumWeights = 0;
  for (let i = 0; i < fullMonths; i++) {
    const w = 0.3 + rng() * 0.7;
    weights.push(w);
    sumWeights += w;
  }

  const profits: number[] = [];
  let distributedProfit = 0;
  for (let i = 0; i < fullMonths; i++) {
    if (i === fullMonths - 1) {
      profits.push(totalProfit - distributedProfit);
    } else {
      const p = Math.round(totalProfit * (weights[i] / sumWeights));
      profits.push(p);
      distributedProfit += p;
    }
  }

  const data: MonthlyBreakdownRow[] = [];
  let currentBalance = amount;
  const currentDate = new Date(start);

  for (let i = 0; i < visibleMonthCount; i++) {
    const monthLabel = currentDate.toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
    });
    const opening = currentBalance;
    const interest = profits[i] ?? 0;
    const closing = opening + interest;
    const yieldPercent = opening > 0 ? (interest / opening) * 100 : 0;

    data.push({
      monthIndex: i + 1,
      monthLabel,
      opening,
      interest,
      closing,
      yieldPercent,
    });

    currentBalance = closing;
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  return data;
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function getDurationDays(investmentDate: string, returnDate: string): number {
  const inv = new Date(investmentDate);
  const ret = new Date(returnDate);
  return Math.round((ret.getTime() - inv.getTime()) / (1000 * 60 * 60 * 24));
}

export function getDurationBucket(days: number): 60 | 90 | 120 | null {
  if (days <= 70) return 60;
  if (days <= 100) return 90;
  if (days <= 135) return 120;
  return null;
}

export function getMonthKey(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function getMonthLabel(key: string): { month: string; year: string } {
  const [year, month] = key.split("-");
  return { month: MONTH_NAMES[parseInt(month, 10) - 1] ?? "-", year: year ?? "-" };
}
