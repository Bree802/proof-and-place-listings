import { describe, expect, it } from "vitest";
import {
  hasActivePlan,
  isExpiryActive,
  MPESA_PLANS,
  normalizeKenyanPhone,
  newPaymentProfile,
  PAYMENT_POLL_INTERVAL_MS,
  PAYMENT_POLL_TIMEOUT_MS,
} from "@/lib/mpesa-payment";

const now = new Date("2026-11-26T03:03:00Z");

describe("M-Pesa plans", () => {
  it("charges KSh 50 for a 30-day tenant contact unlock", () => {
    expect(MPESA_PLANS.TENANT_UNLOCK.amountKsh).toBe(50);
    expect(MPESA_PLANS.TENANT_UNLOCK.durationLabel).toBe("30 days");
  });

  it("charges KSh 1,000 for a 30-day host Featured Reel", () => {
    expect(MPESA_PLANS.HOST_FEATURED_REEL.amountKsh).toBe(1000);
    expect(MPESA_PLANS.HOST_FEATURED_REEL.durationLabel).toBe("30 days");
  });

  it("polls every three seconds for up to 45 seconds", () => {
    expect(PAYMENT_POLL_INTERVAL_MS).toBe(3000);
    expect(PAYMENT_POLL_TIMEOUT_MS).toBe(45000);
  });
});

describe("permanent Appwrite profiles", () => {
  it.each(["tenant", "host"] as const)(
    "creates a %s profile with both paid services locked",
    (role) => {
      expect(newPaymentProfile("appwrite-user-1", role)).toEqual({
        user_id: "appwrite-user-1",
        Role: role,
        contact_unlock_expires_at: null,
        featured_reel_expires_at: null,
      });
    },
  );
});

describe("Kenyan phone numbers", () => {
  it.each(["0712345678", "0112345678", "0712 345 678", "+254712345678", "254112345678"])(
    "accepts and normalizes %s",
    (phone) => expect(normalizeKenyanPhone(phone)).toMatch(/^254(7|1)\d{8}$/),
  );

  it.each(["0212345678", "071234567", "07123456789", "+15551234567", "not a phone"])(
    "rejects %s",
    (phone) => expect(normalizeKenyanPhone(phone)).toBeNull(),
  );
});

describe("profile expiry gates", () => {
  it("unlocks contacts only while the expiry is later than now", () => {
    expect(
      hasActivePlan({ contact_unlock_expires_at: "2026-11-26T03:03:01Z" }, "TENANT_UNLOCK", now),
    ).toBe(true);
    expect(
      hasActivePlan({ contact_unlock_expires_at: "2026-11-26T03:03:00Z" }, "TENANT_UNLOCK", now),
    ).toBe(false);
    expect(
      hasActivePlan({ contact_unlock_expires_at: "2026-11-25T03:03:00Z" }, "TENANT_UNLOCK", now),
    ).toBe(false);
  });

  it("does not confuse the two subscription fields", () => {
    const profile = {
      featured_reel_expires_at: "2026-12-26T03:03:00Z",
      contact_unlock_expires_at: null,
    };
    expect(hasActivePlan(profile, "HOST_FEATURED_REEL", now)).toBe(true);
    expect(hasActivePlan(profile, "TENANT_UNLOCK", now)).toBe(false);
  });

  it("keeps missing and invalid expiries locked", () => {
    expect(isExpiryActive(null, now)).toBe(false);
    expect(isExpiryActive(undefined, now)).toBe(false);
    expect(isExpiryActive("not-a-date", now)).toBe(false);
    expect(hasActivePlan(null, "TENANT_UNLOCK", now)).toBe(false);
  });
});
