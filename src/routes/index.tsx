import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Add listing — Listing Capture" },
      { name: "description", content: "Add a house or shop listing with a live GPS-stamped proof photo." },
      { property: "og:title", content: "Add listing — Listing Capture" },
      { property: "og:description", content: "Add a house or shop listing with a live GPS-stamped proof photo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddListing,
});

const MAX_ACCURACY = 50;
const newCode = () => String(Math.floor(1000 + Math.random() * 9000));

type Capture = { blob: Blob; url: string; lat: number; lng: number; acc: number; code: string };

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
  const streamRef = useRef<MediaStream | null>(null);
  const [code, setCode] = useState("----");
  const [camErr, setCamErr] = useState<string | null>(null);
  const [camReady, setCamReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [capture, setCapture] = useState<Capture | null>(null);
  const [form, setForm] = useState({ title: "", type: "house", rent: "", phone: "" });

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamReady(false);
  };

  const startCamera = async () => {
    setCamErr(null);
    setCode(newCode());
    if (!window.isSecureContext) return setCamErr("Camera needs a secure (https) connection.");
    if (!navigator.mediaDevices?.getUserMedia) return setCamErr("This browser does not support the live camera.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamReady(true);
    } catch (e) {
      setCamErr(cameraError(e));
    }
  };

  useEffect(() => {
    startCamera();
    return stopCamera;
  }, []);

  const takePhoto = async () => {
    const video = videoRef.current;
    if (!video || !camReady) return;
    setMsg(null);
    if (!navigator.geolocation) return setMsg("This browser cannot share your location.");
    setBusy(true);
    try {
      let pos: GeolocationPosition;
      try {
        pos = await getPosition();
      } catch (e) {
        setMsg(geoError(e as GeolocationPositionError));
        return;
      }
      const { latitude: lat, longitude: lng, accuracy: acc } = pos.coords;
      if (acc > MAX_ACCURACY) {
        setMsg(`GPS accuracy is ${Math.round(acc)} m. It must be ${MAX_ACCURACY} m or better — move outside and try again.`);
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(video, 0, 0);
      const now = new Date();
      const lines = [
        `CODE ${code}`,
        `Lat ${lat.toFixed(6)}  Lng ${lng.toFixed(6)}  ±${Math.round(acc)}m`,
        now.toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "medium" }),
      ];
      const fs = Math.max(18, Math.round(canvas.width / 32));
      ctx.font = `bold ${fs}px monospace`;
      const pad = fs * 0.6;
      const boxH = lines.length * fs * 1.3 + pad;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(0, canvas.height - boxH, canvas.width, boxH);
      ctx.fillStyle = "#ffd400";
      lines.forEach((l, i) => ctx.fillText(l, pad, canvas.height - boxH + pad / 2 + fs * 1.3 * (i + 1) - fs * 0.25));
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
      if (!blob) return setMsg("Could not create the photo. Try again.");
      setCapture({ blob, url: URL.createObjectURL(blob), lat, lng, acc, code });
      stopCamera();
    } finally {
      setBusy(false);
    }
  };

  const retake = () => {
    if (capture) URL.revokeObjectURL(capture.url);
    setCapture(null);
    startCamera();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!capture) return setMsg("Take a proof photo with GPS before saving.");
    if (capture.acc > MAX_ACCURACY) return setMsg("GPS accuracy is not good enough. Retake the photo.");
    const rent = Number(form.rent);
    if (!form.title.trim() || !Number.isFinite(rent) || rent < 0) return setMsg("Fill in a title and a valid rent.");
    if (!/^\+?[0-9]{9,14}$/.test(form.phone.replace(/\s/g, ""))) return setMsg("Enter a valid phone number, e.g. 0712345678.");
    setBusy(true);
    const path = `${crypto.randomUUID()}.jpg`;
    const up = await supabase.storage.from("listing-photos").upload(path, capture.blob, { contentType: "image/jpeg" });
    if (up.error) {
      setBusy(false);
      return setMsg("Photo upload failed. Check your connection and try again.");
    }
    const { error } = await supabase.from("listings").insert({
      title: form.title.trim(),
      type: form.type,
      rent_ksh: Math.round(rent),
      phone: form.phone.replace(/\s/g, ""),
      photo_path: path,
      latitude: capture.lat,
      longitude: capture.lng,
      accuracy_m: capture.acc,
      capture_code: capture.code,
    });
    setBusy(false);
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
          <h2 className="font-semibold">Proof photo</h2>
          {!capture ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                Your code: <span className="font-mono text-lg font-bold text-foreground">{code}</span>
              </p>
              <div className="relative mt-2 aspect-[3/4] overflow-hidden rounded-md bg-muted">
                <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
                {camReady && <span className="stamp absolute left-2 top-2">CODE {code}</span>}
                {camErr && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm">
                    <p>{camErr}</p>
                    <button type="button" className="btn-secondary" onClick={startCamera}>Retry</button>
                  </div>
                )}
              </div>
              <button type="button" className="btn-primary mt-3 w-full" disabled={!camReady || busy} onClick={takePhoto}>
                {busy ? "Getting GPS…" : "Take photo"}
              </button>
            </>
          ) : (
            <>
              <img src={capture.url} alt="Stamped proof" className="mt-2 w-full rounded-md" />
              <p className="mt-2 text-sm text-muted-foreground">GPS accuracy ±{Math.round(capture.acc)} m · code {capture.code}</p>
              <button type="button" className="btn-secondary mt-2 w-full" onClick={retake}>Retake</button>
            </>
          )}
        </section>

        {msg && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{msg}</p>}

        <button type="submit" className="btn-primary w-full" disabled={busy || !capture}>
          {busy && capture ? "Saving…" : "Save listing"}
        </button>
      </form>
    </main>
  );
}
