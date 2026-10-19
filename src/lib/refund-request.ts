import { z } from "zod";

export const refundRequestSchema = z.object({
  listing_id: z.string().uuid(),
  reason: z.enum(["suspected_fake", "no_available_units"]),
  contact_phone: z.string().transform((value) => value.replace(/\s/g, "")).pipe(z.string().regex(/^\+?[0-9]{9,14}$/, "Enter a valid contact phone number.")),
  payment_reference: z.string().trim().min(1, "Enter your listing-access payment reference.").max(120),
  details: z.string().trim().max(500).transform((value) => value || null),
});