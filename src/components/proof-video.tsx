import { useState } from "react";
import { Play, Video } from "lucide-react";
import { appwriteStorage, VIDEOS_BUCKET_ID } from "@/integrations/appwrite/client";
import { Button } from "@/components/ui/button";

export function ProofVideo({ path, title }: { path: string | null; title: string }) {
  const [started, setStarted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const source = path ? appwriteStorage.getFileDownload(VIDEOS_BUCKET_ID, path) : null;
  
  const videoSource = source
    ? (() => {
        const url = new URL(source);
        if (attempt) url.searchParams.set("retry", String(attempt));
        return url.toString();
      })()
    : null;

  if (!videoSource || failed) {
    return <div className="space-y-2 p-3 text-sm" role="alert">
      <p>Video is unavailable or could not play. Retry, or try an updated Safari or Chrome.</p>
      {path && <Button type="button" variant="outline" onClick={() => { setAttempt((value) => value + 1); setFailed(false); setStarted(true); }}>Retry video</Button>}
    </div>;
  }

  if (!started) {
    return <button
      type="button"
      className="group flex aspect-video w-full flex-col items-center justify-center gap-3 bg-muted p-6 text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      onClick={() => setStarted(true)}
      aria-label={`Play proof video for ${title}`}
    >
      <Video className="size-10 opacity-40" aria-hidden="true" />
      <span className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm">
        <Play className="size-4 fill-current" aria-hidden="true" />
        Tap to play proof video
      </span>
      <span className="text-xs">GPS-stamped · loads only when you tap</span>
    </button>;
  }

  return <video
    key={videoSource}
    src={videoSource}
    controls
    autoPlay
    playsInline
    preload="auto"
          
    onError={() => setFailed(true)}
    className="aspect-video w-full bg-muted object-contain"
    aria-label={`Proof video for ${title}`}
  />;
}
