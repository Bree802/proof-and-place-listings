import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/proof/$id")({
  server: { handlers: { GET: async ({ params, request }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) return new Response(null, { status: 404 });
    const { publicBackend } = await import("@/lib/public-backend.server");
    const { data: listing, error } = await publicBackend().from("listings").select("video_path").eq("id", params.id).maybeSingle();
    if (error) return new Response(null, { status: 503 });
    if (!listing?.video_path) return new Response(null, { status: 404 });
    // Privileged storage access is allowed only after the public RLS visibility check.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: video, error: videoError } = await supabaseAdmin.storage.from("listing-photos").download(listing.video_path);
    if (videoError || !video) return new Response(null, { status: 404 });
    const headers = new Headers({ "Content-Type": video.type || "video/webm", "Accept-Ranges": "bytes", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
    const range = request.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${video.size}` } });
      const start = match[1] ? Number(match[1]) : Math.max(0, video.size - Number(match[2]));
      const end = match[1] && match[2] ? Math.min(Number(match[2]), video.size - 1) : video.size - 1;
      if (start > end || start >= video.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${video.size}` } });
      headers.set("Content-Range", `bytes ${start}-${end}/${video.size}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(video.slice(start, end + 1), { status: 206, headers });
    }
    headers.set("Content-Length", String(video.size));
    return new Response(video, { headers });
  } } },
});
