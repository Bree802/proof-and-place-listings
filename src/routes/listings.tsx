import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const listingsQuery = queryOptions({
  queryKey: ["listings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("listings").select("*").order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    if (!data.length) return [];
    const withVideo = data.filter((d) => d.video_path);
    const { data: signed } = await supabase.storage
      .from("listing-photos")
      .createSignedUrls(withVideo.map((d) => d.video_path!), 3600);
    const urls = new Map(withVideo.map((d, i) => [d.id, signed?.[i]?.signedUrl ?? null]));
    return data.map((d) => ({ ...d, url: urls.get(d.id) ?? null }));
  },
});

export const Route = createFileRoute("/listings")({
  head: () => ({
    meta: [
      { title: "Saved listings — Listing Capture" },
      { name: "description", content: "Saved listings with GPS-stamped proof videos." },
      { property: "og:title", content: "Saved listings — Listing Capture" },
      { property: "og:description", content: "Saved listings with GPS-stamped proof videos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listingsQuery),
  component: Listings,
});

function Listings() {
  const { data } = useSuspenseQuery(listingsQuery);
  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Listings</h1>
        <Link to="/" className="btn-primary text-sm">+ Add</Link>
      </header>
      {data.length === 0 && <p className="text-muted-foreground">No listings yet.</p>}
      <ul className="space-y-4">
        {data.map((l) => (
          <li key={l.id} className="overflow-hidden rounded-lg border bg-card">
            {l.url && <video src={l.url} controls playsInline preload="metadata" className="w-full" aria-label={`Proof video for ${l.title}`} />}
            <div className="space-y-1 p-3 text-sm">
              <p className="text-base font-semibold">{l.title}</p>
              <p className="capitalize">{l.type} · KSh {l.rent_ksh.toLocaleString("en-KE")} / month</p>
              <p><a className="text-primary underline" href={`tel:${l.phone}`}>{l.phone}</a></p>
              <p className="font-mono text-xs text-muted-foreground">
                {l.latitude.toFixed(6)}, {l.longitude.toFixed(6)} ±{Math.round(l.accuracy_m)} m · code {l.capture_code}
              </p>
              <p className="text-xs text-muted-foreground">Saved {new Date(l.created_at).toLocaleString("en-KE")} (server time)</p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
