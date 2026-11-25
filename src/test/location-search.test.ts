import { describe, expect, it } from "vitest";
import { distanceKm, formatDistance, nearbyListings } from "@/lib/location-search";

const ngara = { lat: -1.274, lng: 36.831 };
const listings = [
  { id: "ngara", latitude: -1.2745, longitude: 36.8305 },
  { id: "kilimani", latitude: -1.292, longitude: 36.787 },
  { id: "mombasa", latitude: -4.0435, longitude: 39.6682 },
];

describe("renter location search", () => {
  it("includes listings inside the chosen radius and excludes distant listings", () => {
    const results = nearbyListings(listings, ngara, 10);
    expect(results.map((result) => result.listing.id)).toEqual(["ngara", "kilimani"]);
  });

  it("sorts pin and current-location results from nearest to farthest", () => {
    const results = nearbyListings([...listings].reverse(), ngara, 10);
    expect(results[0]?.listing.id).toBe("ngara");
    expect(results[0]?.distanceKm).toBeLessThan(results[1]?.distanceKm ?? 0);
  });

  it("applies a smaller radius without changing listing coordinates", () => {
    expect(nearbyListings(listings, ngara, 1).map((result) => result.listing.id)).toEqual(["ngara"]);
    expect(distanceKm(ngara, ngara)).toBe(0);
  });

  it("shows short distances in metres", () => {
    expect(formatDistance(0.056)).toBe("56 m away");
  });
});
