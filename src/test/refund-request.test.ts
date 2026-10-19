import { describe, expect, it } from "vitest";
import { refundRequestSchema } from "@/lib/refund-request";

const input = { listing_id: "11111111-1111-4111-8111-111111111111", contact_phone: "0712 345 678", payment_reference: "ACCESS-123", details: "", reason: "suspected_fake" };

describe("Renter refund requests", () => {
  it("accepts suspected fake listings as review requests without granting approval", () => {
    const result = refundRequestSchema.parse({ ...input, status: "approved" });
    expect(result.reason).toBe("suspected_fake");
    expect(result).not.toHaveProperty("status");
  });
  it("accepts no remaining available units as a refund request reason", () => {
    expect(refundRequestSchema.parse({ ...input, reason: "no_available_units" }).reason).toBe("no_available_units");
  });
  it("rejects unrelated reasons and requires a listing-access payment reference", () => {
    expect(refundRequestSchema.safeParse({ ...input, reason: "changed_mind" }).success).toBe(false);
    expect(refundRequestSchema.safeParse({ ...input, payment_reference: " " }).success).toBe(false);
  });
});