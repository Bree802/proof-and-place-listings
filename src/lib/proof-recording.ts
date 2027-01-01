export const MAX_ACCURACY = 50;
export const CLIP_OPTIONS = [10,30,60];
export const CLIP_DEFAULT = 60;
export const MAX_CLIP_BYTES = 30 * 1024 * 1024;

export function cameraErrorDetails(error: unknown) {
  if (typeof error !== "object" || error === null) {
    return { name: "UnknownError", message: "No additional error details were provided." };
  }

  const name = "name" in error && typeof error.name === "string" ? error.name : "UnknownError";
  const message = "message" in error && typeof error.message === "string"
    ? error.message
    : "No additional error details were provided.";
  return { name, message };
}

export function cameraErrorMessage(error: unknown) {
  const { name, message } = cameraErrorDetails(error);
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera permission was denied. Allow camera access in your browser settings, then tap Retry.";
  }
  return `Camera error (${name}): ${message} Check that the camera is available and supported, then tap Retry.`;
}

export function validGPS(lat: number, lng: number, accuracy: number) {
  return Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180 && Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= MAX_ACCURACY;
}

export function recordingDimensions(width: number, height: number) {
  return height > width ? { width: 540, height: 960 } : { width: 960, height: 540 };
}


export function remainingSeconds(start: number, now: number, duration: number) {
  return Math.max(0, Math.ceil(duration - (now - start) / 1000));
}

export function createRecorder(stream: MediaStream) {
    const types = ["video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/webm", "video/mp4;codecs=avc1", "video/mp4", ""];
  
  for (const mimeType of types) {
    if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) continue;
    try {
      return new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 1_250_000 });
    } catch { /* Some phones advertise a codec but cannot initialize it. */ }
  }
  throw new Error("No supported video recorder");
}
export type GpsSample = { lat: number; lng: number; acc: number; timestamp: number; receivedAt: number };

export const GPS_WARMUP_MS = 15_000;
export const GPS_GOOD_SAMPLES = 3;

/** Keeps fresh readings only: drops repeated cached fixes (same GPS timestamp) and invalid values. */
export function addGpsSample(samples: GpsSample[], s: GpsSample): GpsSample[] {
  if (!validGPS(s.lat, s.lng, s.acc) && !(Number.isFinite(s.acc) && s.acc > MAX_ACCURACY)) return samples;
  if (samples.some((o) => o.timestamp === s.timestamp)) return samples;
  return [...samples, s];
}

const metres = (a: GpsSample, b: GpsSample) => {
  const r = 6371000, toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad, dLng = (b.lng - a.lng) * toRad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
};

/** Heuristics for spoofed GPS, tuned so a phone standing still indoors passes. Returns a reason or null. */
export function mockLocationReason(samples: GpsSample[]): string | null {
  if (samples.length < GPS_GOOD_SAMPLES) return null;
  if (samples.every((s) => Math.abs(s.receivedAt - s.timestamp) > 5 * 60_000)) return "The GPS time does not match your phone's clock.";
  if (samples.length >= 5) {
    const f = samples[0]!;
    const frozen = samples.every((s) => s.lat === f.lat && s.lng === f.lng && s.acc === f.acc);
    if (frozen && Number.isInteger(f.acc) && f.acc <= 5) return "GPS position and accuracy stayed artificially fixed.";
  }
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1]!, b = samples[i]!;
    const secs = Math.max(1, Math.abs(b.timestamp - a.timestamp) / 1000);
    const moved = Math.max(0, metres(a, b) - a.acc - b.acc);
    if (moved > 500 && moved / secs > 70) return "Your GPS position jumped impossibly fast between readings.";
  }
  return null;
}

export type GpsAssessment =
  | { status: "ok"; best: GpsSample }
  | { status: "waiting" }
  | { status: "fake"; reason: string }

  | { status: "low-accuracy"; bestAccuracy: number | null };

/** Decide after each reading: keep waiting, accept, or give a clear reason. */
export function assessGps(samples: GpsSample[], elapsedMs: number): GpsAssessment {
  const good = samples.filter((s) => validGPS(s.lat, s.lng, s.acc));
  const fake = mockLocationReason(good);
  if (fake) return { status: "fake", reason: fake };
  if (good.length >= GPS_GOOD_SAMPLES) return { status: "ok", best: good.reduce((x, y) => (y.acc < x.acc ? y : x)) };
  if (elapsedMs < GPS_WARMUP_MS) return { status: "waiting" };
  if (good.length >= 1) return { status: "ok", best: good.reduce((x, y) => (y.acc < x.acc ? y : x)) };
  const accs = samples.map((s) => s.acc).filter(Number.isFinite);
  return { status: "low-accuracy", bestAccuracy: accs.length ? Math.min(...accs) : null };
}
