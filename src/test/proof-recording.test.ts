import { describe, expect, it } from "vitest";
import { CLIP_DEFAULT, CLIP_OPTIONS, validGPS, recordingDimensions, remainingSeconds, cameraErrorDetails, cameraErrorMessage } from "@/lib/proof-recording";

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
  it("shows permission guidance only for permission errors", () => {
    expect(cameraErrorMessage({ name: "NotAllowedError", message: "denied" })).toContain("Camera permission was denied.");
    expect(cameraErrorMessage({ name: "PermissionDeniedError", message: "denied" })).toContain("Camera permission was denied.");
    expect(cameraErrorMessage({ name: "NotReadableError", message: "device busy" })).toContain("Camera error (NotReadableError): device busy");
    expect(cameraErrorMessage({ name: "NotFoundError", message: "no camera" })).toContain("Camera error (NotFoundError): no camera");
  });
  it("identifies overconstrained errors for the camera fallback", () => {
    expect(cameraErrorDetails({ name: "OverconstrainedError", message: "facingMode" }).name).toBe("OverconstrainedError");
    expect(cameraErrorMessage({ name: "OverconstrainedError", message: "facingMode" })).toContain("Camera error (OverconstrainedError): facingMode");
  });
  it("allows 50 metre GPS accuracy but rejects anything worse or invalid", () => {
    expect(validGPS(-1.2921, 36.8219, 50)).toBe(true);
    expect(validGPS(-1.2921, 36.8219, 50.01)).toBe(false);
    expect(validGPS(-1.2921, 36.8219, NaN)).toBe(false);
    expect(validGPS(-1.2921, 36.8219, -1)).toBe(false);
    expect(validGPS(NaN, 36.8219, 10)).toBe(false);
  });
});
import { mockLocationReason, assessGps, addGpsSample } from "@/lib/proof-recording";
const s = (lat: number, lng: number, acc: number, t: number) => ({ lat, lng, acc, timestamp: t, receivedAt: t });
describe("Mock location blocking", () => {
  it("accepts natural GPS jitter", () => {
    expect(mockLocationReason([s(-1.29210, 36.82190, 12.4, 0), s(-1.29211, 36.82192, 11.8, 1000), s(-1.29209, 36.82191, 13.1, 2000)])).toBeNull();
  });
  it("accepts a phone standing still indoors with identical readings", () => {
    expect(mockLocationReason([s(-1.2921, 36.8219, 18.3, 0), s(-1.2921, 36.8219, 18.3, 1000), s(-1.2921, 36.8219, 18.3, 2000)])).toBeNull();
  });
  it("blocks long frozen readings with perfect whole-number accuracy", () => {
    expect(mockLocationReason([0, 1, 2, 3, 4].map((i) => s(-1.2921, 36.8219, 3, i * 1000)))).not.toBeNull();
  });
  it("blocks impossible jumps", () => {
    expect(mockLocationReason([s(-1.2921, 36.8219, 10.2, 0), s(-1.2921, 36.8219, 11.3, 1000), s(-1.3, 36.9, 9.7, 2000)])).not.toBeNull();
  });
  it("does not treat GPS drift within accuracy as a jump", () => {
    expect(mockLocationReason([s(-1.2921, 36.8219, 45, 0), s(-1.2927, 36.8219, 45, 1000), s(-1.2921, 36.8219, 40, 2000)])).toBeNull();
  });
  it("blocks GPS timestamps far from the phone clock", () => {
    const x = (lat: number, t: number) => ({ lat, lng: 36.82, acc: 12.3, timestamp: t - 10 * 60_000, receivedAt: t });
    expect(mockLocationReason([x(-1.29210, 0), x(-1.29211, 1000), x(-1.29212, 2000)])).not.toBeNull();
  });
});
describe("GPS warm-up", () => {
  it("keeps waiting while accuracy is above 50 m early on", () => {
    expect(assessGps([s(-1.29, 36.82, 120, 0)], 3000).status).toBe("waiting");
  });
  it("accepts once accuracy improves to 50 m or better", () => {
    expect(assessGps([s(-1.29, 36.82, 120, 0), s(-1.29, 36.82, 30, 1000), s(-1.29, 36.82, 25, 2000), s(-1.29, 36.82, 22, 3000)], 4000).status).toBe("ok");
  });
  it("reports low accuracy after the 15-second warm-up", () => {
    expect(assessGps([s(-1.29, 36.82, 80, 0)], 15000)).toEqual({ status: "low-accuracy", bestAccuracy: 80 });
  });
  it("ignores repeated cached readings", () => {
    expect(addGpsSample([s(-1.29, 36.82, 20, 0)], s(-1.29, 36.82, 20, 0))).toHaveLength(1);
  });
});
