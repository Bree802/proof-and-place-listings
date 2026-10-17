import { describe, expect, it } from "vitest";
import { CLIP_DEFAULT, CLIP_OPTIONS, validGPS, recordingDimensions, remainingSeconds } from "@/lib/proof-recording";

describe("Proof recording requirements", () => {
  it("defaults to 60 seconds and never offers longer clips", () => {
    expect(CLIP_DEFAULT).toBe(60);
    expect(Math.max(...CLIP_OPTIONS)).toBe(60);
    expect(remainingSeconds(1000, 61000, 60)).toBe(0);
    expect(remainingSeconds(1000, 60500, 60)).toBe(1);
  });
  it("records landscape at 1280 by 720", () => {
    expect(recordingDimensions(640, 480)).toEqual({ width: 1280, height: 720 });
    expect(recordingDimensions(1920, 1080)).toEqual({ width: 1280, height: 720 });
  });
  it("records portrait at 720 by 1280", () => {
    expect(recordingDimensions(480, 640)).toEqual({ width: 720, height: 1280 });
  });
  it("allows 50 metre GPS accuracy but rejects anything worse or invalid", () => {
    expect(validGPS(-1.2921, 36.8219, 50)).toBe(true);
    expect(validGPS(-1.2921, 36.8219, 50.01)).toBe(false);
    expect(validGPS(-1.2921, 36.8219, NaN)).toBe(false);
    expect(validGPS(-1.2921, 36.8219, -1)).toBe(false);
    expect(validGPS(NaN, 36.8219, 10)).toBe(false);
  });
});