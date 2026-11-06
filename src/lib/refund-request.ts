import { z } from "zod";

/** Refunds apply only when a paid service was not unlocked after payment. */
export const REFUNDABLE_REASONS = ["contact_unlock_not_received", "featured_listing_not_received"] as const;
export const SERVICE_PRICES_KSH = { contact_unlock_not_received: 50, featured_listing_not_received: 1000 } as const;
export const isRefundableReason = (reason: string) => (REFUNDABLE_REASONS as readonly string[]).includes(reason);

export const refundRequestSchema = z.object({
  listing_id: z.string().uuid(),
  reason: z.enum(REFUNDABLE_REASONS),
  contact_phone: z.string().transform((value) => value.replace(/\s/g, "")).pipe(z.string().regex(/^\+?[0-9]{9,14}$/, "Enter a valid contact phone number.")),
  payment_reference: z.string().trim().min(1, "Enter your payment reference.").max(120),
  details: z.string().trim().max(500).transform((value) => value || null),
});
