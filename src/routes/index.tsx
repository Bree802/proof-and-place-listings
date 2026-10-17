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
const CLIP_SECONDS = 5;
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

