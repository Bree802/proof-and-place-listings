import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ID, Permission, Role } from "appwrite";
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, VIDEOS_BUCKET_ID } from "@/integrations/appwrite/client";

import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import fixWebmDuration from "fix-webm-duration";
import { describeSaveError, type SaveStep } from "@/lib/save-error";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import { unitsSchema } from "@/lib/availability";
import { MAX_ACCURACY, CLIP_OPTIONS, CLIP_DEFAULT, MAX_CLIP_BYTES, validGPS, recordingDimensions, remainingSeconds, createRecorder, assessGps, addGpsSample, GPS_WARMUP_MS, type GpsAssessment, type GpsSample } from "@/lib/proof-recording";
import { createListing } from "@/lib/listings.api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Add listing — Keja Direct" },
      { name: "description", content: "Add a house or shop listing with a live GPS-stamped proof video." },
      { property: "og:title", content: "Add listing — Keja Direct" },
      { property: "og:description", content: "Add a house or shop listing with a live GPS-stamped proof video." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddListing,
});

const newCode = () => String(Math.floor(1000 + Math.random() * 9000));
type Capture = { blob: Blob; url: string; ext: string; type: string; lat: number; lng: number; acc: number; code: string };
const clipLabel = (s: number) => `${s} sec`;

function cameraError(e: unknown): string {
  const name = (e as { name?: string })?.name;
  if (name === "NotAllowedError") return "Camera permission was denied. Allow camera access in your browser settings, then tap Retry.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device.";
  if (name === "NotReadableError") return "The camera is being used by another app. Close it and tap Retry.";
  return "Could not start the camera. Tap Retry.";
}

function geoError(e: GeolocationPositionError): string {
  if (e.code === e.PERMISSION_DENIED) return "Location permission was denied. Allow location access to record the proof video.";
  if (e.code === e.TIMEOUT) return "Getting your location took too long. Move to an open area and try again.";
  return "Your location could not be found. Turn on GPS and try again.";
}

/** Watches GPS for up to the warm-up window, letting accuracy improve; stops listening in every case. */
function collectGps(alive: () => boolean, progress: (m: string) => void): Promise<GpsAssessment> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    let samples: GpsSample[] = [];
    let done = false;
    const finish = (fn: () => void) => { if (done) return; done = true; navigator.geolocation.clearWatch(id); clearInterval(tick); fn(); };
    const check = () => {
      if (!alive()) return finish(() => resolve({ status: "waiting" }));
      const r = assessGps(samples, Date.now() - start);
      if (r.status !== "waiting") finish(() => resolve(r));
      else {
        const last = samples[samples.length - 1];
        progress(last ? `Improving GPS accuracy… currently ${Math.round(last.acc)} m (need ${MAX_ACCURACY} m).` : "Finding your location…");
      }
    };
    const id = navigator.geolocation.watchPosition(
      (p) => { samples = addGpsSample(samples, { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, timestamp: p.timestamp, receivedAt: Date.now() }); check(); },
      (e) => { if (e.code === e.PERMISSION_DENIED || Date.now() - start > GPS_WARMUP_MS) finish(() => reject(e)); },
      { enableHighAccuracy: true, timeout: GPS_WARMUP_MS + 5000, maximumAge: 0 },
    );
    const tick = setInterval(check, 1000);
  });
}

function AddListing() {
  const { userId } = useAppwriteAccount();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mountedRef = useRef(false);
  const cameraRequestRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const deadlineRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [frame, setFrame] = useState({ width: 1280, height: 720 });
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
  const [form, setForm] = useState({ title: "", area: "", type: "house", rent: "", deposit: "", amenities: "", phone: "", phone2: "", units: "" });

  // Draw the live camera + stamp onto the canvas every frame; the canvas is what gets recorded.
  const drawLoop = () => {
    const v = videoRef.current, c = canvasRef.current;
    if (v && c && v.videoWidth) {
      const w = c.width, h = c.height;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      // Cover the fixed 720p frame without stretching the camera image.
      const scale = Math.max(w / v.videoWidth, h / v.videoHeight);
      const sw = w / scale, sh = h / scale;
      ctx.drawImage(v, (v.videoWidth - sw) / 2, (v.videoHeight - sh) / 2, sw, sh, 0, 0, w, h);
      const g = gpsRef.current;
      const lines = [
        `CODE ${codeRef.current}`,
        g ? `Lat ${g.lat.toFixed(6)}  Lng ${g.lng.toFixed(6)}  ±${Math.round(g.acc)}m` : "GPS: waiting…",
        new Date().toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "medium" }),
      ];
      const fs = Math.max(18, Math.round(c.width / 40));
      ctx.font = `bold ${fs}px monospace`;
      const pad = fs * 0.6;
      const boxH = lines.length * fs * 1.3 + pad;
      ctx.fillStyle = getComputedStyle(c).getPropertyValue("--proof-stamp-background").trim();
      ctx.fillRect(0, c.height - boxH, c.width, boxH);
      ctx.fillStyle = getComputedStyle(c).getPropertyValue("--proof-stamp-text").trim();
      lines.forEach((l, i) => ctx.fillText(l, pad, c.height - boxH + pad / 2 + fs * 1.3 * (i + 1) - fs * 0.25, w - pad * 2));
    }
    rafRef.current = requestAnimationFrame(drawLoop);
  };

  const stopCamera = () => {
    cameraRequestRef.current += 1;
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (mountedRef.current) setCamReady(false);
  };

  const startCamera = async () => {
    stopCamera();
    const request = cameraRequestRef.current;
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
      if (!mountedRef.current || request !== cameraRequestRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (!mountedRef.current || request !== cameraRequestRef.current) return;
      const v = videoRef.current, canvas = canvasRef.current;
      if (!v || !canvas || !v.videoWidth) throw new Error("Camera has no frames");
      const dimensions = recordingDimensions(v.videoWidth, v.videoHeight);
      canvas.width = dimensions.width;
      canvas.height = dimensions.height;
      setFrame(dimensions);
      stream.getVideoTracks().forEach((track) => {
        track.onended = () => {
          stopRef.current?.();
          stopCamera();
          if (mountedRef.current) setCamErr("The camera was interrupted. Tap Retry to reconnect.");
        };
      });
      setCamReady(true);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(drawLoop);
    } catch (e) {
      stopCamera();
      if (mountedRef.current) setCamErr(cameraError(e));
    }
  };

  const clearRecordingTimers = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (deadlineRef.current) clearTimeout(deadlineRef.current);
    timerRef.current = null;
    deadlineRef.current = null;
    stopRef.current = null;
  };

  useEffect(() => {
    mountedRef.current = true;
    startCamera();
    const interrupted = () => {
      if (document.hidden && recorderRef.current?.state === "recording") {
        setMsg("Recording stopped because the screen was hidden. Check the clip or record again.");
        stopRef.current?.();
      }
    };
    document.addEventListener("visibilitychange", interrupted);
    return () => {
      mountedRef.current = false;
      clearRecordingTimers();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      recordingStreamRef.current?.getTracks().forEach((t) => t.stop());
      stopCamera();
      document.removeEventListener("visibilitychange", interrupted);
    };
  }, []);

  useEffect(() => () => { if (capture) URL.revokeObjectURL(capture.url); }, [capture]);

  const record = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !camReady) return;
    setMsg(null);
    if (!navigator.geolocation) return setMsg("This browser cannot share your location.");
    setBusy("gps");
    let result: GpsAssessment;
    try {
      result = await collectGps(() => mountedRef.current, (n) => setMsg(n));
    } catch (e) {
      setBusy(null);
      return setMsg(geoError(e as GeolocationPositionError));
    }
    if (!mountedRef.current) return;
    if (result.status === "fake") {
      setBusy(null);
      return setMsg(`Recording blocked: possible fake GPS app. ${result.reason} Turn off any mock location app, then tap Record again. Your listing details are kept.`);
    }
    if (result.status !== "ok") {
      setBusy(null);
      const best = "bestAccuracy" in result && result.bestAccuracy != null ? `Best GPS accuracy was ${Math.round(result.bestAccuracy)} m; ` : "";
      return setMsg(`${best}it must be ${MAX_ACCURACY} m or better. Step near a window or outside, then tap Record again. Your listing details are kept.`);
    }
    setMsg(null);
    const { lat, lng, acc } = result.best;
    gpsRef.current = { lat, lng, acc };
    const cameraTrack = streamRef.current?.getVideoTracks()[0];
    if (!cameraTrack || cameraTrack.readyState !== "live") {
      setBusy(null);
      return setMsg("The camera disconnected. Tap Retry before recording.");
    }
    if (typeof canvas.captureStream !== "function") {
      setBusy(null);
      return setMsg("This browser cannot record stamped video. Open this page in an updated Safari or Chrome.");
    }
    // Include GPS on the very first recorded frame.
    cancelAnimationFrame(rafRef.current);
    drawLoop();
    let rec: MediaRecorder;
    try {
      const output = canvas.captureStream(30);
      recordingStreamRef.current = output;
      rec = createRecorder(output);
      recorderRef.current = rec;
    } catch {
      recordingStreamRef.current?.getTracks().forEach((t) => t.stop());
      setBusy(null);
      return setMsg("Video recording is not supported on this browser. Try updated Safari or Chrome.");
    }
    const chunks: Blob[] = [];
    const capturedCode = codeRef.current;
    let failed = false;
    let startedAt = performance.now();
    let stoppedAt = startedAt;
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onerror = () => {
      failed = true;
      setMsg("Recording failed. Tap Retry and record again.");
      stopRef.current?.();
    };
    rec.onstop = async () => {
      clearRecordingTimers();
      recordingStreamRef.current?.getTracks().forEach((t) => t.stop());
      recordingStreamRef.current = null;
      recorderRef.current = null;
      if (!mountedRef.current) return;
      stopCamera();
      const type = (rec.mimeType || chunks[0]?.type || "video/webm").split(";")[0] ?? "video/webm";
      let blob = new Blob(chunks, { type });
      if (failed || !blob.size) {
        setBusy(null);
        setCamErr("No usable video was recorded. Tap Retry.");
        return;
      }
      if (blob.size > MAX_CLIP_BYTES) {
        setBusy(null);
        setCamErr("The clip was too large. Tap Retry to record a shorter clip.");
        return;
      }
      if (type.includes("webm")) {
        try { blob = await fixWebmDuration(blob, Math.max(1, stoppedAt - startedAt), { logger: false }); }
        catch { /* Keep a playable original if timing repair is unavailable. */ }
      }
      if (!mountedRef.current) return;
      setCapture({ blob, url: URL.createObjectURL(blob), ext: type.includes("mp4") ? "mp4" : "webm", type, lat, lng, acc, code: capturedCode });
      setBusy(null);
    };
    try {
      rec.start(500);
    } catch {
      rec.onstop = null;
      recordingStreamRef.current?.getTracks().forEach((t) => t.stop());
      recorderRef.current = null;
      setBusy(null);
      return setMsg("Could not start recording. Try again or use updated Safari or Chrome.");
    }
    startedAt = performance.now();
    setBusy("rec");
    setLeft(secs);
    stopRef.current = () => {
      stoppedAt = performance.now();
      clearRecordingTimers();
      if (rec.state !== "inactive") rec.stop();
    };
    timerRef.current = setInterval(() => {
      const remaining = remainingSeconds(startedAt, performance.now(), secs);
      setLeft(remaining);
      if (!remaining) stopRef.current?.();
    }, 200);
    deadlineRef.current = setTimeout(() => stopRef.current?.(), secs * 1000);
  };

  const retake = () => {
    setCapture(null);
    startCamera();
  };

    const [agreed, setAgreed] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  

    const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!capture) return setMsg("Record a proof video with GPS before saving.");
    if (!userId) return setMsg("Sign in before saving so only you can update your listing.");
    if (!agreed) return setMsg("Tick the box agreeing to have your contacts hidden behind a paywall before saving.");
    const units = unitsSchema.safeParse(Number(form.units));
    if (!form.units.trim() || !units.success) return setMsg("Enter a whole number of available units, 0 or more.");
    if (!validGPS(capture.lat, capture.lng, capture.acc)) return setMsg("GPS accuracy is not good enough. Record again.");
    const rent = Number(form.rent);
    const deposit = Number(form.deposit);
    if (!form.title.trim() || !Number.isFinite(rent) || rent < 0) return setMsg("Fill in a title and a valid rent.");
    if (!form.deposit.trim() || !Number.isFinite(deposit) || deposit < 0) return setMsg("Enter a valid deposit amount, 0 or more.");
    if (!form.amenities.trim()) return setMsg("List the amenities, or enter None.");
    if (!/^\+?[0-9]{9,14}$/.test(form.phone.replace(/\s/g, ""))) return setMsg("Enter a valid primary contact, e.g. 0712345678.");
    const secondaryPhone = form.phone2.replace(/\s/g, "");
    if (secondaryPhone && !/^\+?[0-9]{9,14}$/.test(secondaryPhone)) return setMsg("Enter a valid second contact, or leave it empty.");

    setBusy("save");
    setUploadPct(0);
    let step: SaveStep = "upload to storage";

    try {
      const fileId = ID.unique();
      const fileName = `${fileId}.${capture.ext}`;
      const permissions = [
        Permission.read(Role.user(userId)),
        Permission.update(Role.user(userId)),
        Permission.delete(Role.user(userId)),
      ];
      const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB chunks for 4G stability
      const totalSize = capture.blob.size;
      let uploadedFileId = fileId;

      for (let offset = 0; offset < totalSize; offset += CHUNK_SIZE) {
        const end = Math.min(offset + CHUNK_SIZE, totalSize);
        const chunk = capture.blob.slice(offset, end, capture.type);

        for (let attempt = 1; ; attempt++) {
          try {
            const formData = new FormData();
            formData.append("fileId", uploadedFileId);
            formData.append("file", chunk, fileName);
            if (offset === 0) {
              permissions.forEach((perm) => formData.append("permissions[]", perm));
            }

            const headers: Record<string, string> = {
              "X-Appwrite-Project": APPWRITE_PROJECT_ID,
            };

            // Pass localStorage session fallback for custom domain (kejadirect.store)
            const cookieFallback = localStorage.getItem("cookieFallback");
            if (cookieFallback) {
              headers["X-Fallback-Cookies"] = cookieFallback;
            }

            if (totalSize > CHUNK_SIZE) {
              headers["Content-Range"] = `bytes ${offset}-${end - 1}/${totalSize}`;
              if (offset > 0) headers["x-appwrite-id"] = uploadedFileId;
            }

            const uploadRes = await fetch(
              `${APPWRITE_ENDPOINT}/storage/buckets/${VIDEOS_BUCKET_ID}/files`,
              {
                method: "POST",
                headers,
                credentials: "include",
                body: formData,
              },
            );

                        if (!uploadRes.ok) {
              const errData = await uploadRes.json().catch(() => null);
              throw new Error(errData?.message || `Storage upload failed (${uploadRes.status})`);
            }

            const result = await uploadRes.json();
            if (result?.$id || result?.id) {
              uploadedFileId = result.$id || result.id;
            }

            setUploadPct(Math.round((end / totalSize) * 100));
            break;
          } catch (uploadError) {
            if (attempt >= 3) throw uploadError;
            await new Promise((resolve) => setTimeout(resolve, 1500));
          }
        }
      }

      step = "insert into the database";
      await createListing({
        title: form.title.trim(),
        owner_id: userId,
        available_units: units.data,
        area: form.area.trim(),
        type: form.type,
        rent_ksh: Math.round(rent),
        deposit_ksh: Math.round(deposit),
        amenities: form.amenities.trim(),
        phone: form.phone.replace(/\s/g, ""),
        secondary_phone: secondaryPhone || null,
        video_path: uploadedFileId,
        latitude: capture.lat,
        longitude: capture.lng,
        accuracy_m: capture.acc,
        capture_code: capture.code,
      });
    } catch (error) {
      setMsg(describeSaveError(error, step, capture.blob.size));
      return;
    } finally {
      setBusy(null);
      setUploadPct(0);
    }

    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    await queryClient.invalidateQueries({ queryKey: ["area-alerts"] });
    await queryClient.invalidateQueries({ queryKey: ["management"] });
    navigate({ to: "/manage" });
  };

  return (

    } finally {
      setBusy(null);
      setUploadPct(0);
    }

    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    await queryClient.invalidateQueries({ queryKey: ["area-alerts"] });
    await queryClient.invalidateQueries({ queryKey: ["management"] });
    navigate({ to: "/manage" });
  };

      
      
    step = "insert into the database";
    await createListing({
      title: form.title.trim(),
      owner_id: userId,
      available_units: units.data,
      area: form.area.trim(),
      type: form.type,
      rent_ksh: Math.round(rent),
      deposit_ksh: Math.round(deposit),
      amenities: form.amenities.trim(),
      phone: form.phone.replace(/\s/g, ""),
      secondary_phone: secondaryPhone || null,
      video_path: fileId,
      latitude: capture.lat,
      longitude: capture.lng,
      accuracy_m: capture.acc,
      capture_code: capture.code,
    });
    } catch (error) {
      setMsg(describeSaveError(error, step, capture.blob.size));
      return;
    } finally {
      setBusy(null);
    }
    await queryClient.invalidateQueries({ queryKey: ["listings"] });
    await queryClient.invalidateQueries({ queryKey: ["area-alerts"] });
    await queryClient.invalidateQueries({ queryKey: ["management"] });
    navigate({ to: "/manage" });
  };

  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <header className="mb-4 flex items-center justify-between">
        <div><p className="text-sm font-bold text-primary">Keja Direct</p><h1 className="text-2xl font-bold">Add listing</h1></div>
        <Link to="/listings" className="text-sm font-medium text-primary underline">View listings</Link>
      </header>

      <form onSubmit={submit} className="space-y-4">
        {!userId && <Button asChild variant="outline"><Link to="/appwrite_auth">Sign in to save a listing</Link></Button>}
        <label className="block">
          <span className="text-sm font-medium">Title</span>
          <input className="field" required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="2-bedroom, Kilimani" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Location</span>
          <input className="field" required maxLength={120} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="Ngara, Nairobi" />
          <span className="mt-1 block text-xs text-muted-foreground">Enter the neighbourhood and town or city.</span>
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
          <span className="text-sm font-medium">Deposit (KSh)</span>
          <input className="field" required inputMode="numeric" type="number" min={0} value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} placeholder="25000" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Amenities</span>
          <textarea className="field" required rows={3} maxLength={1000} value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} placeholder="Water, electricity, parking, security…" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Primary contact</span>
          <input className="field" required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0712 345 678" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Second contact <span className="font-normal text-muted-foreground">(optional, recommended)</span></span>
          <input className="field" type="tel" value={form.phone2} onChange={(e) => setForm({ ...form, phone2: e.target.value })} placeholder="0712 345 678" />
        </label>

        <label className="block"><span className="text-sm font-medium">Available units</span><input className="field" type="number" min={0} max={2147483647} step={1} required value={form.units} onChange={(e) => setForm({ ...form, units: e.target.value })} /></label>
        <section className="rounded-lg border bg-card p-3">
          <h2 className="font-semibold">Proof video</h2>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Clip length">
            {CLIP_OPTIONS.map((s) => (
              <Button
                key={s}
                type="button"
                disabled={!!busy}
                aria-pressed={secs === s}
                onClick={() => setSecs(s)}
                className={secs === s ? "btn-primary px-3 py-1 text-sm" : "btn-secondary px-3 py-1 text-sm"}
              >
                {clipLabel(s)}
              </Button>
            ))}
          </div>
          {!capture ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                Your code: <span className="font-mono text-lg font-bold text-foreground">{code}</span>
              </p>
              <div className={`relative mt-2 overflow-hidden rounded-md bg-muted ${frame.height > frame.width ? "aspect-[9/16]" : "aspect-video"}`}>
                <video ref={videoRef} playsInline muted autoPlay className="pointer-events-none absolute h-px w-px opacity-0" />
                <canvas ref={canvasRef} className="h-full w-full object-contain" />
                {busy === "rec" && <span className="stamp absolute right-2 top-2">● REC {left}s</span>}
                {camErr && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm">
                    <p>{camErr}</p>
                    <Button type="button" className="btn-secondary" onClick={startCamera}>Retry</Button>
                  </div>
                )}
              </div>
              <Button type="button" className="btn-primary mt-3 w-full" disabled={!camReady || !!busy} onClick={record}>
                {busy === "gps" ? "Getting GPS…" : busy === "rec" ? `Recording… ${left}s left` : `Record ${clipLabel(secs)} video`}
              </Button>
              {busy === "rec" && (
                <Button type="button" className="btn-secondary mt-2 w-full" onClick={() => stopRef.current?.()}>
                  Stop &amp; keep clip
                </Button>
              )}
            </>
          ) : (
            <>
              <video src={capture.url} controls playsInline preload="metadata" aria-label="Recorded proof video" onError={() => setMsg("This clip could not play. Record again or try updated Safari or Chrome.")} className="mt-2 w-full rounded-md" />
              <p className="mt-2 text-sm text-muted-foreground">GPS accuracy ±{Math.round(capture.acc)} m · code {capture.code}</p>
              <Button type="button" className="btn-secondary mt-2 w-full" disabled={!!busy} onClick={retake}>Record again</Button>
            </>
          )}
        </section>

        <p role="note" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm font-medium text-destructive">No booking or viewing fees are allowed on Keja Direct. Agents or hosts who charge them will have their listings taken down immediately. Asking for deposit or rent before a viewing also hides your listing pending review.</p>

        <label className="flex items-start gap-2 rounded-md border bg-card p-3 text-sm">
          <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1" />
          <span>I agree to having my contacts hidden behind a paywall to be revealed to paying renters on the platform</span>
        </label>

        {msg && <p role="alert" className="whitespace-pre-wrap break-words rounded-md bg-destructive/10 p-3 text-sm text-destructive">{msg}</p>}

                <Button type="submit" className="btn-primary w-full" disabled={!!busy || !capture || !agreed}>
          {busy === "save" ? (uploadPct < 100 ? `Uploading video… ${uploadPct}%` : "Saving listing…") : "Save listing"}
        </Button>
        
      </form>
    </main>
  );
}
