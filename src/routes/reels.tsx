import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getPublicListings } from "@/lib/listings.functions";
import { isFeaturedInReels, FREE_FEATURE_ENDS_AT } from "@/lib/reels";

const reelsQuery = queryOptions({ queryKey: ["listings"], staleTime: 0, queryFn: () => getPublicListings() });

export const Route = createFileRoute("/reels")({
  head: () => ({
    meta: [
      { title: "Reels — featured houses on Keja Direct" },
      { name: "description", content: "Swipe through featured rental listings with GPS-stamped proof videos on Keja Direct." },
      { property: "og:title", content: "Reels — featured houses on Keja Direct" },
      { property: "og:description", content: "Swipe through featured rental listings with GPS-stamped proof videos on Keja Direct." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(reelsQuery),
  component: Reels,
});

function Reels() {
  const { data } = useSuspenseQuery(reelsQuery);
  const reels = data.filter((l) => isFeaturedInReels(l));
  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <header className="mb-3">
        <p className="text-sm font-bold text-primary">Keja Direct</p>
        <h1 className="text-2xl font-bold">Reels</h1>
        <p className="text-sm text-muted-foreground">Featured houses and shops. Listings added before {FREE_FEATURE_ENDS_AT.toLocaleDateString("en-KE", { dateStyle: "long" })} are featured free.</p>
      </header>
      {reels.length === 0 ? <p className="text-muted-foreground">No featured listings yet.</p> : (
        <ul className="h-[75vh] snap-y snap-mandatory space-y-4 overflow-y-auto rounded-lg">
          {reels.map((l) => (
            <li key={l.id} className="relative flex h-[75vh] snap-start flex-col overflow-hidden rounded-lg border bg-card">
              {l.video_path && <video src={`/api/public/proof/${l.id}`} controls playsInline loop muted preload="metadata" className="min-h-0 flex-1 bg-muted object-contain" aria-label={`Proof video for ${l.title}`} />}
              <div className="space-y-1 p-3 text-sm">
                <p className="text-base font-semibold">{l.title}</p>
                <p className="capitalize text-muted-foreground">{l.area} · {l.type} · KSh {l.rent_ksh.toLocaleString("en-KE")} / month</p>
                <Link to="/listings" hash={`listing-${l.id}`} className="text-primary underline">View listing details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
