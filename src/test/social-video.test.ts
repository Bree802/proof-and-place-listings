import { describe, expect, it } from "vitest";
import { socialVideoFilename } from "@/lib/social-video";

describe("social video filenames", () => {
  it("uses safe area and title slugs with the selected recording format", () => {
    expect(socialVideoFilename({ area: "Fedha Estate", title: "Shop #5" }, "video/mp4")).toBe(
      "fedha-estate-shop-5-kejadirect.mp4",
    );
    expect(socialVideoFilename({ area: null, title: "Ngara bedsitter" }, "video/webm")).toBe(
      "area-ngara-bedsitter-kejadirect.webm",
    );
  });
});
