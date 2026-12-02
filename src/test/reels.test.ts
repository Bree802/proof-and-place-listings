import { describe, expect, it } from "vitest";
import {
  canViewFullReelDetails,
  hasProfileReelBoost,
  isFeaturedInReels,
  prioritizeProfileReels,
} from "@/lib/reels";

const base = {
  available_units: 2,
  review_required: false,
  verified_fake: false,
  featured_until: null,
};
const now = new Date("2027-02-10T00:00:00Z");

describe("reels featuring", () => {
  it("shows full Reel details only while tenant contact unlock is active", () => {
    expect(
      canViewFullReelDetails({ contact_unlock_expires_at: "2027-02-20T00:00:00Z" }, now),
    ).toBe(true);
    expect(
      canViewFullReelDetails({ contact_unlock_expires_at: now.toISOString() }, now),
    ).toBe(false);
    expect(canViewFullReelDetails(null, now)).toBe(false);
  });

  it("features listings uploaded in the first month for free", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2026-12-15T00:00:00Z" }, now)).toBe(true);
  });
  it("does not feature unpaid listings uploaded after the first month", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2027-02-05T00:00:00Z" }, now)).toBe(false);
  });
  it("features paid listings after the first month while payment is active", () => {
    expect(
      isFeaturedInReels(
        { ...base, created_at: "2027-02-05T00:00:00Z", featured_until: "2027-02-20T00:00:00Z" },
        now,
      ),
    ).toBe(true);
  });
  it("stops featuring when the paid month expires", () => {
    expect(
      isFeaturedInReels(
        { ...base, created_at: "2027-01-05T00:00:00Z", featured_until: "2027-02-05T00:00:00Z" },
        now,
      ),
    ).toBe(false);
  });
  it("never features hidden listings", () => {
    expect(
      isFeaturedInReels({ ...base, available_units: 0, created_at: "2026-12-15T00:00:00Z" }, now),
    ).toBe(false);
  });
  it("leaves out listings uploaded before launch", () => {
    expect(isFeaturedInReels({ ...base, created_at: "2026-11-24T10:00:00Z" }, now)).toBe(false);
  });

  it("boosts a host's own listings while the Appwrite profile payment is active", () => {
    const listing = { ...base, owner_id: "host-1", created_at: "2027-02-05T00:00:00Z" };
    const profile = { featured_reel_expires_at: "2027-02-20T00:00:00Z" };
    expect(hasProfileReelBoost(listing, "host-1", profile, now)).toBe(true);
  });

  it("does not let one host's payment boost another host's listing", () => {
    const listing = { ...base, owner_id: "host-2", created_at: "2027-02-05T00:00:00Z" };
    const profile = { featured_reel_expires_at: "2027-02-20T00:00:00Z" };
    expect(hasProfileReelBoost(listing, "host-1", profile, now)).toBe(false);
  });

  it("removes the profile boost immediately at expiry", () => {
    const listing = { ...base, owner_id: "host-1", created_at: "2027-02-05T00:00:00Z" };
    const profile = { featured_reel_expires_at: now.toISOString() };
    expect(hasProfileReelBoost(listing, "host-1", profile, now)).toBe(false);
  });

  it("places profile-boosted listings first without changing the order of other reels", () => {
    const first = {
      ...base,
      id: "ordinary-1",
      owner_id: "host-2",
      created_at: "2027-02-05T00:00:00Z",
    };
    const second = {
      ...base,
      id: "boosted",
      owner_id: "host-1",
      created_at: "2027-02-05T00:00:00Z",
    };
    const third = {
      ...base,
      id: "ordinary-2",
      owner_id: "host-3",
      created_at: "2027-02-05T00:00:00Z",
    };
    const profile = { featured_reel_expires_at: "2027-02-20T00:00:00Z" };
    expect(
      prioritizeProfileReels([first, second, third], "host-1", profile, now).map(
        (listing) => listing.id,
      ),
    ).toEqual(["boosted", "ordinary-1", "ordinary-2"]);
  });
});
