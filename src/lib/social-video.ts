import type { Listing } from "@/lib/listings";
import { appwriteStorage, VIDEOS_BUCKET_ID } from "@/integrations/appwrite/client";

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const OVERLAY_FONT = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export function socialVideoMimeType(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    throw new Error("Video recording is unavailable in this browser.");
  }
  const candidates = [
    "video/mp4;codecs=h264",
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  const supported = candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
  if (!supported) throw new Error("This browser cannot record MP4 or WebM video.");
  return supported;
}

export function socialVideoFilename(
  listing: Pick<Listing, "area" | "title">,
  mimeType: string,
): string {
  const extension = mimeType.startsWith("video/mp4") ? "mp4" : "webm";
  const clean = (value: string) =>
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "listing";
  return `${clean(listing.area ?? "area")}-${clean(listing.title)}-kejadirect.${extension}`;
}

function drawSocialFrame(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  listing: Listing,
) {
  const scale = Math.max(WIDTH / video.videoWidth, HEIGHT / video.videoHeight) * 1.08;
  const drawWidth = video.videoWidth * scale;
  const drawHeight = video.videoHeight * scale;
  context.drawImage(
    video,
    (WIDTH - drawWidth) / 2,
    (HEIGHT - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );

  const area = listing.area?.trim() || "Area not provided";
  const title = `${listing.type === "shop" ? "Shop" : "House"} • ${area}`;
  const rent = `KSh ${listing.rent_ksh.toLocaleString("en-KE")}/mo`;
  const deposit =
    listing.deposit_ksh === null
      ? "Deposit: Not provided"
      : `Deposit: KSh ${listing.deposit_ksh.toLocaleString("en-KE")}`;
  const units = `${listing.available_units ?? 0} units available`;
  const amenities = listing.amenities?.trim() || "Amenities not listed";
  const date = new Date(listing.created_at).toLocaleDateString("en-KE");

  context.fillStyle = "rgba(8, 14, 24, 0.88)";
  context.beginPath();
  context.roundRect(64, 112, 730, 438, 28);
  context.fill();
  context.fillStyle = "#ffffff";
  context.textBaseline = "top";
  context.font = `700 50px ${OVERLAY_FONT}`;
  context.fillText(title, 104, 158, 650);
  context.font = `700 38px ${OVERLAY_FONT}`;
  context.fillText(`${rent} • ${deposit}`, 104, 258, 650);
  context.font = `700 36px ${OVERLAY_FONT}`;
  context.fillText(`${units} • ${amenities}`, 104, 346, 650);

  context.fillStyle = "rgba(12, 118, 83, 0.96)";
  context.beginPath();
  context.roundRect(104, 448, 460, 78, 39);
  context.fill();
  context.fillStyle = "#ffffff";
  context.font = `700 30px ${OVERLAY_FONT}`;
  context.fillText(`GPS Verified • ${date}`, 132, 471, 405);

  context.fillStyle = "rgba(8, 14, 24, 0.9)";
  context.beginPath();
  context.roundRect(64, 1260, 660, 82, 41);
  context.fill();
  context.fillStyle = "#ffffff";
  context.font = `700 29px ${OVERLAY_FONT}`;
  context.fillText("Link in bio • kejadirect.store", 96, 1285, 600);
}

export async function downloadSocialVideo(
  listing: Listing,
  onPreparing: (preparing: boolean) => void,
): Promise<void> {
  if (!listing.video_path) throw new Error("This listing has no proof video to download.");

  onPreparing(true);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  let videoObjectUrl: string | null = null;
  let animationFrame = 0;
  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  try {
    const mimeType = socialVideoMimeType();
    const url = appwriteStorage.getFileDownload(VIDEOS_BUCKET_ID, listing.video_path);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not fetch proof video (HTTP ${response.status}).`);
    videoObjectUrl = URL.createObjectURL(await response.blob());
    video.src = videoObjectUrl;

    await new Promise<void>((resolve, reject) => {
      video.addEventListener("loadedmetadata", () => resolve(), { once: true });
      video.addEventListener(
        "error",
        () => reject(new Error("The proof video could not be decoded.")),
        { once: true },
      );
      video.load();
    });

    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas recording is unavailable in this browser.");
    const paint = () => {
      if (
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.videoWidth &&
        video.videoHeight
      ) {
        drawSocialFrame(context, video, listing);
      }
      animationFrame = requestAnimationFrame(paint);
    };
    paint();
    stream = canvas.captureStream(FPS);
    recorder = new MediaRecorder(stream, { mimeType });
    const chunks: BlobPart[] = [];
    recorder.addEventListener("dataavailable", (event) => {
      if (event.data.size) chunks.push(event.data);
    });

    const recorded = new Promise<Blob>((resolve, reject) => {
      recorder?.addEventListener("error", () => reject(new Error("Video recording failed.")), {
        once: true,
      });
      recorder?.addEventListener("stop", () => resolve(new Blob(chunks, { type: mimeType })), {
        once: true,
      });
      video.addEventListener("ended", () => recorder?.state === "recording" && recorder.stop(), {
        once: true,
      });
    });

    recorder.start(1000);
    await video.play();
    const blob = await recorded;
    const downloadUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = downloadUrl;
    anchor.download = socialVideoFilename(listing, mimeType);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  } finally {
    cancelAnimationFrame(animationFrame);
    if (recorder?.state === "recording") recorder.stop();
    stream?.getTracks().forEach((track) => track.stop());
    video.pause();
    video.removeAttribute("src");
    if (videoObjectUrl) URL.revokeObjectURL(videoObjectUrl);
    onPreparing(false);
  }
}
