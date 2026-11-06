import { describe, expect, it } from "vitest";
import { refundRequestSchema, isRefundableReason, SERVICE_PRICES_KSH } from "@/lib/refund-request";

const input = { listing_id: "11111111-1111-4111-8111-111111111111", contact_phone: "0712 345 678", payment_reference: "ACCESS-123", details: "", reason: "contact_unlock_not_received" };

describe("Refunds for services not unlocked after payment", () => {
  it("accepts a contact unlock that was not received, without granting approval", () => {
    const result = refundRequestSchema.parse({ ...input, status: "approved" });
    expect(result.reason).toBe("contact_unlock_not_received");
    expect(result).not.toHaveProperty("status");
  });
  it("accepts a featured listing that was not received", () => {
    expect(refundRequestSchema.parse({ ...input, reason: "featured_listing_not_received" }).reason).toBe("featured_listing_not_received");
  });
  it("no longer accepts fake-listing or zero-unit refund reasons", () => {
    expect(refundRequestSchema.safeParse({ ...input, reason: "suspected_fake" }).success).toBe(false);
    expect(refundRequestSchema.safeParse({ ...input, reason: "no_available_units" }).success).toBe(false);
    expect(isRefundableReason("no_available_units")).toBe(false);
  });
  it("requires a payment reference", () => expect(refundRequestSchema.safeParse({ ...input, payment_reference: " " }).success).toBe(false));
  it("prices contact unlock at KSh 50 and featured reels at KSh 1000", () => {
    expect(SERVICE_PRICES_KSH.contact_unlock_not_received).toBe(50);
    expect(SERVICE_PRICES_KSH.featured_listing_not_received).toBe(1000);
  });
});
