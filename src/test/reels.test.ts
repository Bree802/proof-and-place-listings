import { describe, expect, it } from "vitest";
import { isFeaturedInReels } from "@/lib/reels";

const base = { available_units: 2, review_required: false, verified_fake: false, featured_until: null };
const now = new Date("2027-02-10T00:00:00Z");

describe("reels featuring", () => {
  it("features listings uploaded in the first month for free", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2026-12-15T00:00:00Z" }, now)).toBe(true);
  });
  it("does not feature unpaid listings uploaded after the first month", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2027-02-05T00:00:00Z" }, now)).toBe(false);
  });
  it("features paid listings after the first month while payment is active", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2027-02-05T00:00:00Z", featured_until: "2027-02-20T00:00:00Z" }, now)).toBe(true);
  });
  it("stops featuring when the paid month expires", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2027-01-05T00:00:00Z", featured_until: "2027-02-05T00:00:00Z" }, now)).toBe(false);
  });
  it("never features hidden listings", () => {
    expect(isFeaturedInReels({ ...base, available_units: 0, created_at: "2026-12-15T00:00:00Z" }, now)).toBe(false);
  });
  it("leaves out listings uploaded before launch", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2026-11-24T10:00:00Z" }, now)).toBe(false);
  });
});
