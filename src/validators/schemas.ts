import { z } from "zod";

export const loginFormSchema = z.object({
  username: z.string().trim().min(1, "Username is required."),
  password: z.string().min(1, "Password is required."),
});

export const slotFormSchema = z
  .object({
    type: z.enum(["FIX", "NON_FIX"]),
    investorName: z.string().trim().min(1, "Investor name is required."),
    mobileNo: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s+/g, ""))
      .refine((v) => /^[6-9]\d{9}$/.test(v), {
        message: "Enter a valid 10-digit mobile number (starts with 6-9).",
      }),
    investmentDate: z
      .string()
      .trim()
      .min(1, "Investment date is required.")
      .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid investment date."),
    returnDate: z
      .string()
      .trim()
      .min(1, "Return date is required.")
      .refine((v) => !Number.isNaN(new Date(v).getTime()), "Invalid return date."),
    quantity: z.coerce
      .number({ message: "Quantity must be a number." })
      .int("Quantity must be a whole number.")
      .min(1, "Quantity must be at least 1."),
    perSlotAmount: z.coerce
      .number({ message: "Investment amount is required." })
      .positive("Investment amount must be greater than 0."),
    perSlotReturn: z.coerce
      .number({ message: "Expected return is required." })
      .positive("Return amount must be greater than 0."),
    status: z.enum(["ACTIVE", "COMPLETED", "OVERDUE"]).optional(),
  })
  .refine((data) => new Date(data.returnDate) > new Date(data.investmentDate), {
    message: "Return date must be after investment date.",
    path: ["returnDate"],
  });

export const monthlyConfigFormSchema = z.object({
  perSlotAmount: z.coerce
    .number({ message: "Per-slot amount is required." })
    .positive("Per-slot amount must be greater than 0."),
  investmentDate: z
    .string()
    .trim()
    .refine((v) => v === "" || !Number.isNaN(new Date(v).getTime()), {
      message: "Please enter a valid investment date.",
    }),
  monthLabel: z.string().trim().max(50, "Month label max 50 characters."),
  yearLabel: z.string().trim().max(10, "Year label max 10 characters."),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type SlotFormValues = z.infer<typeof slotFormSchema>;
export type MonthlyConfigFormValues = z.infer<typeof monthlyConfigFormSchema>;
