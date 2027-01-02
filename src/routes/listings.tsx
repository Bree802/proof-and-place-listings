import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ListingAlerts } from "@/components/listing-alerts";
import { ListingSearch } from "@/components/listing-search";
import { ProofVideo } from "@/components/proof-video";
import { RenterSafetyNote } from "@/components/renter-safety-note";
import { createReport, getPublicListings } from "@/lib/listings.api";
import { formatDistance, nearbyListings, type ActiveLocationSearch } from "@/lib/location-search";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import { useMpesaPayment } from "@/hooks/use-mpesa-payment";
import { MpesaPaymentModal } from "@/components/mpesa-payment-modal";
import { hasActivePlan } from "@/lib/mpesa-payment";
import type { Listing } from "@/lib/listings";
import { DownloadSocialVideoButton } from "@/components/download-social-video-button";
import { toast } from "sonner";

const listingsQuery = queryOptions({
  queryKey: ["listings"],
  staleTime: 0,
  refetchInterval: 60_000,
  refetchOnWindowFocus: "always",
  queryFn: () => getPublicListings(),
});

const REPORT_REASONS = [
  { value: "viewing_fee", label: "Asked for a viewing fee" },
  { value: "payment_before_viewing", label: "Insisted on deposit/rent before viewing" },
  { value: "units_not_updated", label: "Units available not updated for over 7 days" },
] as const;

function ReportForm({ listingId }: { listingId: string }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REPORT_REASONS)[number]["value"]>(REPORT_REASONS[0].value);
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  if (status === "sent") return <p className="pt-2 text-sm font-medium text-primary" role="status">Thank you — your report was sent.</p>;
  if (!open) return <Button type="button" variant="outline" size="sm" className="mt-2 text-destructive" onClick={() => setOpen(true)}>Report caretaker/landlord</Button>;
  const send = async () => {
    setStatus("sending");
    try {
      await createReport({
        listing_id: listingId,
        reason,
        details: details.trim().slice(0, 500) || null,
      });
      setStatus("sent");
      await Promise.all([client.invalidateQueries({ queryKey: ["listings"] }), client.invalidateQueries({ queryKey: ["area-alerts"] }), client.invalidateQueries({ queryKey: ["management"] })]);
    } catch { setStatus("error"); }
  };
  return (
    <div className="mt-2 space-y-2 rounded-md border p-3">
      <p className="font-semibold">What happened?</p>
      {REPORT_REASONS.map((r) => (
        <label key={r.value} className="flex items-start gap-2">
          <input type="radio" name={`reason-${listingId}`} checked={reason === r.value} onChange={() => setReason(r.value)} className="mt-1" />
          <span>{r.label}</span>
        </label>
      ))}
      <textarea className="field" rows={2} maxLength={500} placeholder="Details (optional)" value={details} onChange={(e) => setDetails(e.target.value)} />
      {status === "error" && <p className="text-destructive" role="alert">Report could not be sent. Please try again.</p>}
      <div className="flex gap-2">
        <Button type="button" disabled={status === "sending"} onClick={send}>{status === "sending" ? "Sending…" : "Send report"}</Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}

function CopyListingLinkButton({ listingId }: { listingId: string }) {
  const copyLink = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      const url = new URL("/", window.location.origin);
      url.searchParams.set("listing", listingId);
      await navigator.clipboard.writeText(url.toString());
      toast.success("Link copied!");
    } catch {
      toast.error("Could not copy the link. Please try again.");
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={() => void copyLink()}>
      Copy link
    </Button>
  );
}

export const Route = createFileRoute("/listings")({
  head: () => ({
    meta: [
      { title: "Search rental listings — Keja Direct" },
      { name: "description", content: "Search nearby rentals by place name, map pin, or current location and view GPS-stamped proof videos on Keja Direct." },
      { property: "og:title", content: "Search rental listings — Keja Direct" },
      { property: "og:description", content: "Search nearby rentals by place name, map pin, or current location and view GPS-stamped proof videos on Keja Direct." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listingsQuery),
  component: Listings,
});

function Listings() {
  const { data } = useSuspenseQuery(listingsQuery);
  const client = useQueryClient();
  const { profile, userLabels } = useAppwriteAccount();
  const isAdmin = userLabels.includes("admin");
  const payment = useMpesaPayment();
  const contactsUnlocked = hasActivePlan(profile, "TENANT_UNLOCK");
  const [agreed, setAgreed] = useState(false);
  const [activeSearch, setActiveSearch] = useState<ActiveLocationSearch | null>(null);
  const [highlightedListingId, setHighlightedListingId] = useState<string | null>(null);
  const requestedListingId =
    typeof window === "undefined"
      ? null
      : new URLSearchParams(window.location.search).get("listing");
  useEffect(() => { setAgreed(localStorage.getItem("keja-direct:terms-agreed:v1") === "yes"); }, []);
  const toggleAgreed = (value: boolean) => { setAgreed(value); localStorage.setItem("keja-direct:terms-agreed:v1", value ? "yes" : "no"); };
  const visibleListings = useMemo<Array<{ listing: Listing; distanceKm: number | null }>>(
    () => activeSearch
      ? nearbyListings(data, activeSearch.center, activeSearch.radiusKm)
      : data.map((listing) => ({ listing, distanceKm: null })),
    [activeSearch, data],
  );
  useEffect(() => {
    if (!agreed || !requestedListingId) return;
    const card = document.getElementById(`listing-${requestedListingId}`);
    if (!card) return;

    setHighlightedListingId(requestedListingId);
    const frame = requestAnimationFrame(() => card.scrollIntoView({ behavior: "smooth", block: "center" }));
    const timeout = window.setTimeout(() => setHighlightedListingId(null), 3000);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [agreed, requestedListingId, visibleListings]);
  return (
    <main className="mx-auto max-w-md p-4 pb-12">
      <header className="mb-4 flex items-center justify-between">
        <div><p className="text-sm font-bold text-primary">Keja Direct</p><h1 className="text-2xl font-bold">Listings</h1></div>
        <Link to="/" className="btn-primary text-sm">+ Add</Link>
      </header>
      <RenterSafetyNote className="mb-4" />
      <label className="mb-4 flex items-start gap-2 rounded-md border bg-card p-3 text-sm">
        <input type="checkbox" checked={agreed} onChange={(e) => toggleAgreed(e.target.checked)} className="mt-1" />
        <span>I agree to the <Link to="/terms" className="text-primary underline">terms and conditions</Link> and <Link to="/privacy" className="text-primary underline">privacy policy</Link></span>
      </label>
      {!agreed ? <p className="text-muted-foreground">Tick the box above to view listings.</p> : <>
        <ListingSearch value={activeSearch} onChange={setActiveSearch} />
        <ListingAlerts onView={async (listing) => {
          setActiveSearch(null);
          await client.invalidateQueries({ queryKey: ["listings"] });
          requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`listing-${listing.id}`)?.scrollIntoView({ block: "start" })));
        }} />
        <p className="mb-3 break-words text-sm text-muted-foreground" aria-live="polite">
          {activeSearch
            ? `${visibleListings.length} available ${visibleListings.length === 1 ? "listing" : "listings"} within ${activeSearch.radiusKm} km of ${activeSearch.label}.`
            : `${data.length} available ${data.length === 1 ? "listing" : "listings"}.`}
        </p>
        {visibleListings.length === 0 && <p className="text-muted-foreground">{activeSearch ? "No available listings in this search area. Try a wider radius or another location." : "No available listings yet."}</p>}
        <ul className="space-y-4">
          {visibleListings.map(({ listing: l, distanceKm: distance }) => (
            <li key={l.id} id={`listing-${l.id}`} className={`scroll-mt-4 overflow-hidden rounded-lg border bg-card transition-shadow ${highlightedListingId === l.id ? "ring-4 ring-primary shadow-lg" : ""}`}>
              <ProofVideo path={l.video_path} title={l.title} />
              <div className="space-y-1 p-3 text-sm">
                <p className="text-base font-semibold">{l.title}</p>
                {l.area && <p className="capitalize text-muted-foreground">{l.area}</p>}
                {distance !== null && <p className="font-medium text-primary">{formatDistance(distance)}</p>}
                <p className="capitalize">{l.type} · KSh {l.rent_ksh.toLocaleString("en-KE")} / month</p>
                <p>Deposit: {l.deposit_ksh === null ? "Not provided" : `KSh ${l.deposit_ksh.toLocaleString("en-KE")}`}</p>
                {l.amenities && <p><span className="font-medium">Amenities:</span> <span className="whitespace-pre-wrap">{l.amenities}</span></p>}
                <p>{l.available_units} units available</p>
                <p className="text-xs text-muted-foreground">Availability updated: {l.availability_updated_at ? new Date(l.availability_updated_at).toLocaleString("en-KE") : "Not confirmed"}</p>
                <p className="break-all text-xs text-muted-foreground">Listing reference: {l.id}</p>
                <CopyListingLinkButton listingId={l.id} />
                {contactsUnlocked ? <>
                  {profile?.contact_unlock_expires_at && <p className="text-xs text-primary">Contacts unlocked until {new Date(profile.contact_unlock_expires_at).toLocaleDateString("en-KE")}</p>}
                  <p>Primary contact: <a className="text-primary underline" href={`tel:${l.phone}`}>{l.phone}</a></p>
                  {l.secondary_phone && <p>Second contact: <a className="text-primary underline" href={`tel:${l.secondary_phone}`}>{l.secondary_phone}</a></p>}
                </> : <div className="space-y-2 rounded-md border bg-background p-3">
                  <p className="font-medium">Host contacts are locked.</p>
                  <p className="text-xs text-muted-foreground">One payment unlocks every host contact for 30 days.</p>
                  <Button type="button" size="sm" onClick={() => void payment.start("TENANT_UNLOCK")}>Unlock all contacts · KSh 50 / 30 days</Button>
                </div>}
                <p className="font-mono text-xs text-muted-foreground">
                  {l.latitude.toFixed(6)}, {l.longitude.toFixed(6)} ±{Math.round(l.accuracy_m)} m · code {l.capture_code}
                </p>
                <p className="text-xs text-muted-foreground">Saved {new Date(l.created_at).toLocaleString("en-KE")} (server time)</p>
                {isAdmin && <DownloadSocialVideoButton listing={l} />}
                <ReportForm listingId={l.id} />
                 
              </div>
            </li>
          ))}
        </ul>
      </>}
      <MpesaPaymentModal payment={payment} />
    </main>
  );
}
