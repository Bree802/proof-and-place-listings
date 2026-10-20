import { describe, expect, it } from "vitest";
import { matchesWatch, normalizeArea, parsePreferences, type AlertPreferences } from "@/lib/listing-alerts";

const preferences: AlertPreferences = { enabled: true, areas: [{ area: "kilimani", since: "2026-10-20T17:00:00Z" }], readIds: [] };
const listing = { id: "new-house", area: " Kilimani ", type: "house", created_at: "2026-10-20T17:01:00Z" };
describe("Area house-hunting alerts", () => {
  it("matches new houses only in an opted-in area", () => {
    expect(matchesWatch(listing, preferences)).toBe(true);
    expect(matchesWatch({ ...listing, area: "Kileleshwa" }, preferences)).toBe(false);
    expect(matchesWatch({ ...listing, area: null }, preferences)).toBe(false);
  });
  it("excludes shops from house-hunting alerts", () => {
    expect(matchesWatch({ ...listing, type: "shop" }, preferences)).toBe(false);
  });
  it("does not notify about listings saved before or at opt-in", () => {
    expect(matchesWatch({ ...listing, created_at: "2026-10-20T16:59:00Z" }, preferences)).toBe(false);
    expect(matchesWatch({ ...listing, created_at: preferences.areas[0]?.since ?? "" }, preferences)).toBe(false);
  });
  it("stops alerts when disabled or an area is removed", () => {
    expect(matchesWatch(listing, { ...preferences, enabled: false })).toBe(false);
    expect(matchesWatch(listing, { ...preferences, areas: [] })).toBe(false);
  });
  it("remembers enabled areas and read state without case or spacing duplicates", () => {
    expect(normalizeArea("  South   B  ")).toBe("south b");
    expect(parsePreferences(JSON.stringify({ ...preferences, readIds: ["new-house"] }))).toEqual({ ...preferences, readIds: ["new-house"] });
    expect(parsePreferences("not json").enabled).toBe(false);
  });
});