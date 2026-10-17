import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Add listing — Listing Capture" },
      { name: "description", content: "Add a house or shop listing with a live GPS-stamped proof video." },
      { property: "og:title", content: "Add listing — Listing Capture" },
      { property: "og:description", content: "Add a house or shop listing with a live GPS-stamped proof video." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddListing,
});

const MAX_ACCURACY = 50;
const newCode = () => String(Math.floor(1000 + Math.random() * 9000));

type Capture = { blob: Blob; url: string; ext: string; type: string; lat: number; lng: number; acc: number; code: string };
const CLIP_OPTIONS = [10, 30, 60];
const CLIP_DEFAULT = 60;
const clipLabel = (s: number) => `${s} sec`;
const MAX_CLIP_BYTES = 50 * 1024 * 1024;
function pickMime() {
  for (const t of ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

function cameraError(e: unknown): string {
  const name = (e as { name?: string })?.name;
  if (name === "NotAllowedError") return "Camera permission was denied. Allow camera access in your browser settings, then tap Retry.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError") return "The camera is being used by another app. Close it and tap Retry.";
  return "Could not start the camera. Tap Retry.";
}

function geoError(e: GeolocationPositionError): string {
  if (e.code === e.PERMISSION_DENIED) return "Location permission was denied. Allow location access to take the proof photo.";
  if (e.code === e.TIMEOUT) return "Getting your location took too long. Move to an open area and try again.";
  return "Your location could not be found. Turn on GPS and try again.";
}

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((res, rej) =>
    navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }),
  );
}

function AddListing() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const codeRef = useRef("----");
  const gpsRef = useRef<{ lat: number; lng: number; acc: number } | null>(null);
  const [code, setCode] = useState("----");
  const [camErr, setCamErr] = useState<string | null>(null);
  const [camReady, setCamReady] = useState(false);
  const [busy, setBusy] = useState<null | "gps" | "rec" | "save">(null);
  const [left, setLeft] = useState(0);
  const [secs, setSecs] = useState(CLIP_DEFAULT);
  const stopRef = useRef<(() => void) | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [form, setForm] = useState({ title: "", type: "house", rent: "", phone: "" });

  // Draw the live camera + stamp onto the canvas every frame; the canvas is what gets recorded.
  const drawLoop = () => {
    const v = videoRef.current, c = canvasRef.current;
    if (v && c && v.videoWidth) {
      // Record at 720p even if the camera offers more.
      const scale = Math.min(1, 1280 / v.videoWidth, 720 / v.videoHeight);
      const w = Math.round(v.videoWidth * scale);
      const h = Math.round(v.videoHeight * scale);
      if (c.width !== w) { c.width = w; c.height = h; }
      const ctx = c.getContext("2d")!;
      ctx.drawImage(v, 0, 0, w, h);
      const g = gpsRef.current;
      const lines = [
        `CODE ${codeRef.current}`,
        g ? `Lat ${g.lat.toFixed(6)}  Lng ${g.lng.toFixed(6)}  ±${Math.round(g.acc)}m` : "GPS: waiting…",
        new Date().toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "medium" }),
      ];
      const fs = Math.max(18, Math.round(c.width / 32));
      ctx.font = `bold ${fs}px monospace`;
      const pad = fs * 0.6;
      const boxH = lines.length * fs * 1.3 + pad;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(0, c.height - boxH, c.width, boxH);
      ctx.fillStyle = "#ffd400";
      lines.forEach((l, i) => ctx.fillText(l, pad, c.height - boxH + pad / 2 + fs * 1.3 * (i + 1) - fs * 0.25));
    }
    rafRef.current = requestAnimationFrame(drawLoop);
  };

  const stopCamera = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamReady(false);
  };

  const startCamera = async () => {
    setCamErr(null);
    gpsRef.current = null;
    const c = newCode();
    codeRef.current = c;
    setCode(c);
    if (!window.isSecureContext) return setCamErr("Camera needs a secure (https) connection.");
    if (!navigator.mediaDevices?.getUserMedia) return setCamErr("This browser does not support the live camera.");
    if (typeof MediaRecorder === "undefined") return setCamErr("This browser cannot record video. Try Chrome or an updated Safari.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamReady(true);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(drawLoop);
    } catch (e) {
      setCamErr(cameraError(e));
    }
  };

  useEffect(() => {
    startCamera();
    return stopCamera;
  }, []);

  const record = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !camReady) return;
    setMsg(null);
    if (!navigator.geolocation) return setMsg("This browser cannot share your location.");
    setBusy("gps");
    let pos: GeolocationPosition;
    try {
      pos = await getPosition();
    } catch (e) {
      setBusy(null);
      return setMsg(geoError(e as GeolocationPositionError));
    }
    const { latitude: lat, longitude: lng, accuracy: acc } = pos.coords;
    if (acc > MAX_ACCURACY) {
      setBusy(null);
      return setMsg(`GPS accuracy is ${Math.round(acc)} m. It must be ${MAX_ACCURACY} m or better — move outside and try again.`);
    }
    gpsRef.current = { lat, lng, acc };
    const mime = pickMime();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(canvas.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 2_500_000 } : undefined);
    } catch {
      setBusy(null);
      return setMsg("Video recording is not supported on this browser.");
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const type = (rec.mimeType || mime || "video/webm").split(";")[0] ?? "video/webm";
      const blob = new Blob(chunks, { type });
      if (blob.size > MAX_CLIP_BYTES) {
        setBusy(null);
        stopCamera();
        return setMsg(`That clip is too large to upload (${Math.round(blob.size / 1048576)} MB). Record a shorter one.`);
      }
      setCapture({ blob, url: URL.createObjectURL(blob), ext: type.includes("mp4") ? "mp4" : "webm", type, lat, lng, acc, code: codeRef.current });
      setBusy(null);
      stopCamera();
    };
    setBusy("rec");
    rec.start(500);
    let n = secs;
    setLeft(n);
    const t = setInterval(() => {
      n -= 1;
      setLeft(n);
      if (n <= 0) stopRef.current?.();
    }, 1000);
    stopRef.current = () => {
      clearInterval(t);
      stopRef.current = null;
      if (rec.state !== "inactive") rec.stop();
    };
  };

  const retake = () => {
    if (capture) URL.revokeObjectURL(capture.url);
    setCapture(null);
    startCamera();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!capture) return setMsg("Record a proof video with GPS before saving.");
    if (capture.acc > MAX_ACCURACY) return setMsg("GPS accuracy is not good enough. Record again.");
    const rent = Number(form.rent);
    if (!form.title.trim() || !Number.isFinite(rent) || rent < 0) return setMsg("Fill in a title and a valid rent.");
    if (!/^\+?[0-9]{9,14}$/.test(form.phone.replace(/\s/g, ""))) return setMsg("Enter a valid phone number, e.g. 0712345678.");
    setBusy("save");
    const path = `${crypto.randomUUID()}.${capture.ext}`;
    const up = await supabase.storage.from("listing-photos").upload(path, capture.blob, { contentType: capture.type });
    if (up.error) {
      setBusy(null);
      return setMsg("Video upload failed. Check your connection and try again.");
    }
    const { error } = await supabase.from("listings").insert({
      title: form.title.trim(),
      type: form.type,
      rent_ksh: Math.round(rent),
      phone: form.phone.replace(/\s/g, ""),
      video_path: path,
      latitude: capture.lat,
      longitude: capture.lng,
      accuracy_m: capture.acc,
      capture_code: capture.code,
    });
    setBusy(null);
    if (error) return setMsg("Saving failed. Please try again.");
    navigate({ to: "/listings" });
  };

  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Add listing</h1>
        <Link to="/listings" className="text-sm font-medium text-primary underline">View listings</Link>
      </header>

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="text-sm font-medium">Title</span>
          <input className="field" required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="2-bedroom, Kilimani" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Type</span>
          <select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="house">House</option>
            <option value="shop">Shop</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium">Rent (KSh per month)</span>
          <input className="field" required inputMode="numeric" type="number" min={0} value={form.rent} onChange={(e) => setForm({ ...form, rent: e.target.value })} placeholder="25000" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Phone number</span>
          <input className="field" required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0712 345 678" />
        </label>

        <section className="rounded-lg border bg-card p-3">
          <h2 className="font-semibold">Proof video</h2>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Clip length">
            {CLIP_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={!!busy}
                aria-pressed={secs === s}
                onClick={() => setSecs(s)}
                className={secs === s ? "btn-primary px-3 py-1 text-sm" : "btn-secondary px-3 py-1 text-sm"}
              >
                {clipLabel(s)}
              </button>
            ))}
          </div>
          {!capture ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                Your code: <span className="font-mono text-lg font-bold text-foreground">{code}</span>
              </p>
              <div className="relative mt-2 aspect-[3/4] overflow-hidden rounded-md bg-muted">
                <video ref={videoRef} playsInline muted autoPlay className="hidden" />
                <canvas ref={canvasRef} className="h-full w-full object-cover" />
                {busy === "rec" && <span className="stamp absolute right-2 top-2">● REC {left}s</span>}
                {camErr && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm">
                    <p>{camErr}</p>
                    <button type="button" className="btn-secondary" onClick={startCamera}>Retry</button>
                  </div>
                )}
              </div>
              <button type="button" className="btn-primary mt-3 w-full" disabled={!camReady || !!busy} onClick={record}>
                {busy === "gps" ? "Getting GPS…" : busy === "rec" ? `Recording… ${left}s left` : `Record ${clipLabel(secs)} video`}
              </button>
              {busy === "rec" && (
                <button type="button" className="btn-secondary mt-2 w-full" onClick={() => stopRef.current?.()}>
                  Stop &amp; keep clip
                </button>
              )}
            </>
          ) : (
            <>
              <video src={capture.url} controls playsInline className="mt-2 w-full rounded-md" />
              <p className="mt-2 text-sm text-muted-foreground">GPS accuracy ±{Math.round(capture.acc)} m · code {capture.code}</p>
              <button type="button" className="btn-secondary mt-2 w-full" onClick={retake}>Record again</button>
            </>
          )}
        </section>

        {msg && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{msg}</p>}

        <button type="submit" className="btn-primary w-full" disabled={!!busy || !capture}>
          {busy === "save" ? "Saving…" : "Save listing"}
        </button>
      </form>
    </main>
  );
}
