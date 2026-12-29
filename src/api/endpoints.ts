import type {
  AnalyticsOverviewDTO,
  AuthTokenResponse,
  MonthlyConfigDTO,
  PaginationMeta,
  PaymentDTO,
  PaymentType,
  SlotDTO,
  SlotStatus,
  SlotType,
  UserDTO,
} from "@/types/api";
import { apiRequest } from "./client";

export interface ListSlotsParams {
  page?: number;
  limit?: number;
  status?: SlotStatus;
  type?: SlotType;
  search?: string;
  syncStatus?: boolean;
}

export interface CreateSlotPayload {
  type: SlotType;
  quantity: number;
  investorName: string;
  mobileNo: string;
  investmentDate: string;
  returnDate: string;
  amount: number;
  returnAmount: number;
}

export interface UpdateSlotPayload extends Partial<CreateSlotPayload> {
  status?: SlotStatus;
}

export interface CreatePaymentPayload {
  type: PaymentType;
  amount: number;
  paidAt: string;
  note?: string;
}

export interface UpsertMonthlyConfigPayload {
  perSlotAmount: number;
  investmentDate?: string | null;
  monthLabel?: string | null;
  yearLabel?: string | null;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") {
      sp.append(k, String(v));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : "";
}

export const api = {
  async health(): Promise<{ status: string; timestamp: string }> {
    const res = await apiRequest<{ status: string; timestamp: string }>("/api/v1/health", {
      authenticated: false,
      retryOn401: false,
    });
    return res.data;
  },

  async login(username: string, password: string): Promise<AuthTokenResponse> {
    const res = await apiRequest<AuthTokenResponse>("/api/v1/auth/login", {
      method: "POST",
      authenticated: false,
      retryOn401: false,
      body: { username, password },
    });
    return res.data;
  },

  async logout(refreshToken?: string | null): Promise<{ loggedOut: boolean }> {
    const res = await apiRequest<{ loggedOut: boolean }>("/api/v1/auth/logout", {
      method: "POST",
      retryOn401: false,
      body: refreshToken ? { refreshToken } : {},
    });
    return res.data;
  },

  async me(): Promise<UserDTO> {
    const res = await apiRequest<{ user: UserDTO }>("/api/v1/auth/me");
    return res.data.user;
  },

  async getAnalytics(): Promise<AnalyticsOverviewDTO> {
    const res = await apiRequest<AnalyticsOverviewDTO>("/api/v1/analytics");
    return res.data;
  },

  async listSlots(params: ListSlotsParams = {}): Promise<{
    items: SlotDTO[];
    pagination: PaginationMeta;
  }> {
    const q = buildQuery({
      page: params.page,
      limit: params.limit,
      status: params.status,
      type: params.type,
      search: params.search,
      syncStatus: params.syncStatus,
    });
    const res = await apiRequest<{ items: SlotDTO[] }>(`/api/v1/slots${q}`);
    return {
      items: res.data.items,
      pagination: res.meta?.pagination ?? {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: res.data.items.length,
        totalPages: 1,
      },
    };
  },

  async getSlot(id: string): Promise<{ slot: SlotDTO; payments: PaymentDTO[] }> {
    const res = await apiRequest<{ slot: SlotDTO; payments: PaymentDTO[] }>(
      `/api/v1/slots/${id}`
    );
    return res.data;
  },

  async createSlot(payload: CreateSlotPayload): Promise<SlotDTO> {
    const res = await apiRequest<{ slot: SlotDTO }>("/api/v1/slots", {
      method: "POST",
      body: payload,
    });
    return res.data.slot;
  },

  async updateSlot(id: string, payload: UpdateSlotPayload): Promise<SlotDTO> {
    const res = await apiRequest<{ slot: SlotDTO }>(`/api/v1/slots/${id}`, {
      method: "PATCH",
      body: payload,
    });
    return res.data.slot;
  },

  async toggleSlot(id: string): Promise<SlotDTO> {
    const res = await apiRequest<{ slot: SlotDTO }>(`/api/v1/slots/${id}/toggle`, {
      method: "POST",
    });
    return res.data.slot;
  },

  async deleteSlot(id: string): Promise<{ deletedId: string; deletedPaymentsCount: number }> {
    const res = await apiRequest<{ deletedId: string; deletedPaymentsCount: number }>(
      `/api/v1/slots/${id}`,
      { method: "DELETE" }
    );
    return res.data;
  },

  async listPayments(params: {
    page?: number;
    limit?: number;
    slotId?: string;
    type?: PaymentType;
  } = {}): Promise<{ items: PaymentDTO[]; pagination: PaginationMeta }> {
    const q = buildQuery({
      page: params.page,
      limit: params.limit,
      slotId: params.slotId,
      type: params.type,
    });
    const res = await apiRequest<{ items: PaymentDTO[] }>(`/api/v1/payments${q}`);
    return {
      items: res.data.items,
      pagination: res.meta?.pagination ?? {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: res.data.items.length,
        totalPages: 1,
      },
    };
  },

  async listAllPayments(): Promise<PaymentDTO[]> {
    const first = await api.listPayments({ page: 1, limit: 100 });
    const all = [...first.items];
    const totalPages = first.pagination.totalPages;
    if (totalPages > 1) {
      const rest = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, i) =>
          api.listPayments({ page: i + 2, limit: 100 })
        )
      );
      for (const pageRes of rest) {
        all.push(...pageRes.items);
      }
    }
    return all;
  },

  async addSlotPayment(slotId: string, payload: CreatePaymentPayload): Promise<PaymentDTO> {
    const res = await apiRequest<{ payment: PaymentDTO }>(`/api/v1/slots/${slotId}/payments`, {
      method: "POST",
      body: payload,
    });
    return res.data.payment;
  },

  async deletePayment(paymentId: string): Promise<{ deletedId: string; slotId: string }> {
    const res = await apiRequest<{ deletedId: string; slotId: string }>(
      `/api/v1/payments/${paymentId}`,
      { method: "DELETE" }
    );
    return res.data;
  },

  async upsertMonthlyConfig(
    monthKey: string,
    payload: UpsertMonthlyConfigPayload
  ): Promise<MonthlyConfigDTO> {
    const res = await apiRequest<{ config: MonthlyConfigDTO }>(
      `/api/v1/monthly-configs/${monthKey}`,
      {
        method: "PUT",
        body: payload,
      }
    );
    return res.data.config;
  },
};
