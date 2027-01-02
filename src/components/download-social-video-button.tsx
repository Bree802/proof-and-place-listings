import { useState } from "react";
import { Button } from "@/components/ui/button";
import { downloadSocialVideo } from "@/lib/social-video";
import type { Listing } from "@/lib/listings";

export function DownloadSocialVideoButton({ listing }: { listing: Listing }) {
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setError(null);
    try {
      await downloadSocialVideo(listing, setPreparing);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not prepare this video.");
      setPreparing(false);
    }
  };

  return (
    <div className="pt-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={preparing}
        onClick={() => void download()}
      >
        {preparing ? "Preparing video..." : "Download for Socials"}
      </Button>
      {preparing && (
        <p className="mt-1 text-xs text-muted-foreground" role="status">
          Preparing video...
        </p>
      )}
      {error && (
        <p className="mt-1 text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
