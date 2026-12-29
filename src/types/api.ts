export type SlotType = "FIX" | "NON_FIX";
export type SlotStatus = "ACTIVE" | "COMPLETED" | "OVERDUE";
export type PaymentType = "TDS" | "BOOKING";

export interface UserDTO {
  id: string;
  name: string;
  username: string;
  role: "admin";
  createdAt: string;
}

export interface AuthTokenResponse {
  user: UserDTO;
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

export interface SlotDTO {
  id: string;
  type: SlotType;
  quantity: number;
  investorName: string;
  mobileNo: string;
  investmentDate: string;
  returnDate: string;
  amount: number;
  returnAmount: number;
  tdsPaid: number;
  netReturnAmount: number;
  status: SlotStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentDTO {
  id: string;
  slotId: string;
  type: PaymentType;
  amount: number;
  paidAt: string;
  note: string;
  createdAt?: string;
}

export interface MonthlyConfigDTO {
  id?: string;
  monthKey: string;
  perSlotAmount: number;
  investmentDate: string | null;
  monthLabel: string | null;
  yearLabel: string | null;
}

export interface AnalyticsSummaryDTO {
  totalSlots: number;
  activeCount: number;
  completedCount: number;
  overdueCount: number;
  fixCount: number;
  nonFixCount: number;
  totalInvested: number;
  totalReturn: number;
  totalProfit: number;
  roiMarginPercent: number;
  totalTdsCollected: number;
  totalBookingCollected: number;
}

export interface AnalyticsOverviewDTO {
  summary: AnalyticsSummaryDTO;
  slots: SlotDTO[];
  configs: Record<string, MonthlyConfigDTO>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: {
    pagination?: PaginationMeta;
  };
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: { path: string; message: string }[];
  };
}
