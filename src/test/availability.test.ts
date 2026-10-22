import { describe, expect, it } from "vitest";
import { isPublicListing, refundEligible, needsAvailabilityReview, unitsSchema } from "@/lib/availability";
const listing = { available_units: 2, review_required: false, verified_fake: false };
describe("Availability and refund rules", () => {
  it("hides zero units", () => expect(isPublicListing({ ...listing, available_units: 0 })).toBe(false));
  it("keeps reported listings hidden after a positive unit update", () => expect(isPublicListing({ ...listing, available_units: 4, review_required: true })).toBe(false));
  it("requires confirmation of legacy availability", () => expect(isPublicListing({ ...listing, available_units: null })).toBe(false));
  it("hides personally verified fake listings", () => expect(isPublicListing({ ...listing, verified_fake: true })).toBe(false));
  it("accepts only whole nonnegative unit counts", () => { expect(unitsSchema.safeParse(-1).success).toBe(false); expect(unitsSchema.safeParse(1.5).success).toBe(false); expect(unitsSchema.parse(0)).toBe(0); });
  it("makes confirmed zero-unit listings eligible", () => expect(refundEligible({ ...listing, available_units: 0 })).toBe(true));
  it("makes personally verified fake listings eligible", () => expect(refundEligible({ ...listing, verified_fake: true })).toBe(true));
  it("does not treat suspected fake requests as verified eligibility", () => expect(refundEligible(listing)).toBe(false));
  it("requires review immediately for outdated-availability reports", () => { expect(needsAvailabilityReview("units_not_updated")).toBe(true); expect(needsAvailabilityReview("viewing_fee")).toBe(false); });
});