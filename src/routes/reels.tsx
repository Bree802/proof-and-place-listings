import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getPublicListings } from "@/lib/listings.api";
import {
  canViewFullReelDetails,
  hasProfileReelBoost,
  isFeaturedInReels,
  prioritizeProfileReels,
} from "@/lib/reels";
import { RenterSafetyNote } from "@/components/renter-safety-note";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import { appwriteStorage, VIDEOS_BUCKET_ID } from "@/integrations/appwrite/client";

const reelsQuery = queryOptions({
  queryKey: ["listings"],
  staleTime: 0,
  queryFn: () => getPublicListings(),
});

export const Route = createFileRoute("/reels")({
  head: () => ({
    meta: [
      { title: "Featured — verified houses & shops on Keja Direct" },
      {
        name: "description",
        content:
          "Browse featured rental listings from verified hosts with GPS-stamped proof videos on Keja Direct.",
      },
      { property: "og:title", content: "Featured — verified houses & shops on Keja Direct" },
      {
        property: "og:description",
        content:
          "Browse featured rental listings from verified hosts with GPS-stamped proof videos on Keja Direct.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(reelsQuery),
  component: Reels,
});

function Reels() {
  const { data } = useSuspenseQuery(reelsQuery);
  const { profile, userId } = useAppwriteAccount();
  const canViewFullDetails = canViewFullReelDetails(profile);
  const isBoosted = (listing: (typeof data)[number]) =>
    hasProfileReelBoost(listing, userId, profile);
  const reels = prioritizeProfileReels(
    data.filter((listing) => isFeaturedInReels(listing) || isBoosted(listing)),
    userId,
    profile,
  );
  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <header className="mb-3">
        <p className="text-sm font-bold text-primary">Keja Direct</p>
        <h1 className="text-2xl font-bold">Featured</h1>
        <p className="text-sm text-muted-foreground">Verified houses and shops.</p>
      </header>
      <RenterSafetyNote className="mb-3" />
      {reels.length === 0 ? (
        <p className="text-muted-foreground">No featured listings yet.</p>
      ) : (
        <ul className="h-[75vh] snap-y snap-mandatory space-y-4 overflow-y-auto rounded-lg">
          {reels.map((l) => (
            <li
              key={l.id}
              className="relative flex h-[75vh] snap-start flex-col overflow-hidden rounded-lg border bg-card"
            >
              {l.video_path && (
                <video
                  src={appwriteStorage.getFileView(VIDEOS_BUCKET_ID, l.video_path)}
                  controls
                  playsInline
                  loop
                  muted
                  preload="metadata"
                  className="min-h-0 flex-1 bg-muted object-contain"
                  aria-label={`Proof video for ${l.title}`}
                />
              )}
              <div className="space-y-1 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base font-semibold">{l.title}</p>
                  {isBoosted(l) && (
                    <span className="shrink-0 rounded-full bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
                      ✓ Verified
                    </span>
                  )}
                </div>
                <p className="capitalize text-muted-foreground">
                  {l.area || "Location not provided"} · {l.type} · KSh {l.rent_ksh.toLocaleString("en-KE")} / month
                </p>
                {canViewFullDetails && <>
                  <p>Deposit: {l.deposit_ksh === null ? "Not provided" : `KSh ${l.deposit_ksh.toLocaleString("en-KE")}`}</p>
                  {l.amenities && <p><span className="font-medium">Amenities:</span> <span className="whitespace-pre-wrap">{l.amenities}</span></p>}
                  <p>{l.available_units} units available</p>
                  <p className="text-xs text-muted-foreground">Availability updated: {l.availability_updated_at ? new Date(l.availability_updated_at).toLocaleString("en-KE") : "Not confirmed"}</p>
                  <p>Primary contact: <a className="text-primary underline" href={`tel:${l.phone}`}>{l.phone}</a></p>
                  {l.secondary_phone && <p>Second contact: <a className="text-primary underline" href={`tel:${l.secondary_phone}`}>{l.secondary_phone}</a></p>}
                  <p className="break-all text-xs text-muted-foreground">Listing reference: {l.id}</p>
                </>}
                <p className="font-mono text-xs text-muted-foreground">
                  GPS proof: {l.latitude.toFixed(6)}, {l.longitude.toFixed(6)} ±{Math.round(l.accuracy_m)} m · code {l.capture_code}
                </p>
                {canViewFullDetails && <p className="text-xs text-muted-foreground">Saved {new Date(l.created_at).toLocaleString("en-KE")} (server time)</p>}
                <Link to="/listings" hash={`listing-${l.id}`} className="text-primary underline">
                  View listing details
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
