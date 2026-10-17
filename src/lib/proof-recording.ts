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