export const MAX_ACCURACY = 50;
export const CLIP_OPTIONS = [10, 30, 60];
export const CLIP_DEFAULT = 60;
export const MAX_CLIP_BYTES = 50 * 1024 * 1024;

export function validGPS(lat: number, lng: number, accuracy: number) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180 && Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= MAX_ACCURACY;
}

export function recordingDimensions(width: number, height: number) {
  return height > width ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
}

export function remainingSeconds(start: number, now: number, duration: number) {
  return Math.max(0, Math.ceil(duration - (now - start) / 1000));
}

export function createRecorder(stream: MediaStream) {
  const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/webm", ""];
  for (const mimeType of types) {
    if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) continue;
    try {
      return new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 2_500_000 });
    } catch { /* Some phones advertise a codec but cannot initialize it. */ }
  }
  throw new Error("No supported video recorder");
}
export type GpsSample = { lat: number; lng: number; acc: number; timestamp: number; receivedAt: number };

/** Heuristics for spoofed (mock-location) GPS. Returns a reason when suspicious, else null. */
export function mockLocationReason(samples: GpsSample[]): string | null {
  if (samples.length < 3) return "Not enough GPS readings to confirm your location.";
  for (const s of samples) {
    if (Math.abs(s.receivedAt - s.timestamp) > 60_000) return "The GPS time does not match your phone's clock.";
    if (s.acc > 0 && Number.isInteger(s.acc) && s.acc <= 5 && samples.every((o) => o.acc === s.acc)) return "GPS accuracy stayed artificially perfect.";
  }
  const first = samples[0]!;
  const identical = samples.every((s) => s.lat === first.lat && s.lng === first.lng && s.acc === first.acc);
  if (identical) return "Your GPS position did not change at all between readings, which real GPS always does slightly.";
  const metres = (a: GpsSample, b: GpsSample) => {
    const r = 6371000, toRad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * toRad, dLng = (b.lng - a.lng) * toRad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLng / 2) ** 2;
    return 2 * r * Math.asin(Math.sqrt(h));
  };
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1]!, b = samples[i]!;
    const secs = Math.max(0.5, (b.receivedAt - a.receivedAt) / 1000);
    if (metres(a, b) / secs > 50) return "Your GPS position jumped impossibly fast between readings.";
  }
  return null;
}
