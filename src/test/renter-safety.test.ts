import { describe, expect, it } from "vitest";
import { RENTER_SAFETY_POINTS, RENTER_SAFETY_TITLE } from "@/lib/renter-safety";

const text = [RENTER_SAFETY_TITLE, ...RENTER_SAFETY_POINTS].join(" ").toLowerCase();

describe("Renter payment-safety disclaimer", () => {
  it("tells renters never to pay rent or deposit before viewing physically", () => {
    expect(text).toContain("never pay rent or a deposit before you have physically viewed the listing");
  });
  it("states viewing and booking fees are banned", () => {
    expect(text).toContain("viewing or booking fee");
    expect(text).toContain("banned on keja direct");
  });
  it("points renters to reporting", () => {
    expect(text).toContain("report them");
    expect(text).toContain("taken down immediately");
  });
});
