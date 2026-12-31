import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { managementData, updateUnits, reviewListing, reviewRefund } from "@/lib/management.api";
import { Button } from "@/components/ui/button";
import { isPublicListing } from "@/lib/availability";
import { isRefundableReason } from "@/lib/refund-request";
import type { Listing, ListingReport, RefundRequest } from "@/lib/listings";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import { useMpesaPayment } from "@/hooks/use-mpesa-payment";
import { MpesaPaymentModal } from "@/components/mpesa-payment-modal";
import { hasActivePlan } from "@/lib/mpesa-payment";

const managementQuery = queryOptions({ queryKey: ["management"], queryFn: () => managementData(), staleTime: 0 });
export const Route = createFileRoute("/_authenticated/manage")({
  head: () => ({ meta: [{ title: "My listings and review — Keja Direct" }, { name: "description", content: "Manage available units and privately review reports and refund requests." }, { property: "og:title", content: "My listings and review — Keja Direct" }, { property: "og:description", content: "Private listing management and Brenda's review queue." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(managementQuery), component: Manage,
});

function Manage() {
  const { data } = useSuspenseQuery(managementQuery);
  const client = useQueryClient();
  const { profile } = useAppwriteAccount();
  const payment = useMpesaPayment();
  const featuredActive = hasActivePlan(profile, "HOST_FEATURED_REEL");
  const refresh = async () => { await Promise.all([client.invalidateQueries({ queryKey: ["management"] }), client.invalidateQueries({ queryKey: ["listings"] }), client.invalidateQueries({ queryKey: ["area-alerts"] })]); };
  return <main className="mx-auto max-w-md space-y-5 p-4 pb-12"><header className="flex items-center justify-between gap-3"><div><p className="font-bold text-primary">Keja Direct</p><h1 className="text-2xl font-bold">{data.admin ? "Brenda’s review" : "My listings"}</h1></div><Button asChild size="sm"><Link to="/">Add listing</Link></Button></header><Button asChild variant="link" className="p-0"><Link to="/listings">Public listings</Link></Button>
    {!data.admin && <p className="text-sm text-muted-foreground">Review access is reserved for Brenda. You can update listings saved under your account.</p>}
        <section className="space-y-3 rounded-lg border bg-card p-3">
      <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Featured Listing &amp; Verified Badge</h2>{featuredActive && <span className="rounded-full bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">✓ Verified</span>}</div>
      <p className="text-sm text-muted-foreground">Give your listings a Verified badge and priority placement in Featured for 30 days.</p>
      {featuredActive && profile?.featured_reel_expires_at && <p className="text-sm">Active until {new Date(profile.featured_reel_expires_at).toLocaleString("en-KE")}</p>}
      <Button className="w-full" onClick={() => void payment.start("HOST_FEATURED_REEL")}>{featuredActive ? "Renew Featured & Verified · KSh 1,000" : "Get Featured + Verified · KSh 1,000 / 30 days"}</Button>
    </section>

    <section className="space-y-3"><h2 className="text-lg font-semibold">Availability</h2>{!data.listings.length && <p className="text-sm text-muted-foreground">No listings saved under this account yet.</p>}{data.listings.map((listing) => <ListingManager key={listing.id} listing={listing} admin={data.admin} refresh={refresh} />)}</section>
    {data.admin && <><section className="space-y-3 border-t pt-4"><h2 className="text-lg font-semibold">Renter reports</h2>{!data.reports.length && <p>No reports yet.</p>}{data.reports.map((report) => <ReportReview key={report.id} report={report} listing={data.listings.find((l) => l.id === report.listing_id)} refresh={refresh} />)}</section><section className="space-y-3 border-t pt-4"><h2 className="text-lg font-semibold">Refund requests</h2><p className="text-sm text-muted-foreground">Approval does not send money. Return the listing-access payment separately, then record its refund reference.</p>{!data.refunds.length && <p>No refund requests yet.</p>}{data.refunds.map((request) => <RefundReview key={request.id} request={request} listing={data.listings.find((l) => l.id === request.listing_id)} refresh={refresh} />)}</section></>}
    <MpesaPaymentModal payment={payment} />
  </main>;
}

function useAction(refresh: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const run = async (action: () => Promise<unknown>) => { setBusy(true); setMessage(""); try { await action(); await refresh(); setMessage("Saved."); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not save. Try again."); } finally { setBusy(false); } };
  return { busy, message, run };
}
function ListingManager({ listing, admin, refresh }: { listing: Listing; admin: boolean; refresh: () => Promise<void> }) {
  const [units, setUnits] = useState(String(listing.available_units ?? ""));
  const { busy, message, run } = useAction(refresh);
  return <article className="space-y-2 rounded-md border bg-card p-3"><h3 className="break-words font-semibold">{listing.title}</h3><p className="text-sm">{isPublicListing(listing) ? "Visible" : listing.verified_fake ? "Verified fake · hidden" : listing.review_required ? "Awaiting Brenda’s review · hidden" : "No confirmed available units · hidden"}</p><p className="text-xs text-muted-foreground">Availability updated: {listing.availability_updated_at ? new Date(listing.availability_updated_at).toLocaleString("en-KE") : "Not confirmed"}</p><label className="block text-sm">Available units<input className="field" type="number" min={0} max={2147483647} step={1} value={units} onChange={(e) => setUnits(e.target.value)} /></label><div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy || units === ""} onClick={() => run(() => admin ? reviewListing({ id: listing.id, decision: listing.review_required ? "hide" : listing.verified_fake ? "fake" : "restore", units: Number(units) }) : updateUnits({ id: listing.id, units: Number(units) }))}>Update units</Button>{admin && <><Button variant="outline" size="sm" disabled={busy || units === ""} onClick={() => run(() => reviewListing({ id: listing.id, decision: "restore", units: Number(units) }))}>Clear hold</Button><Button variant="destructive" size="sm" disabled={busy || units === ""} onClick={() => { if (window.confirm("Have you personally verified this listing as fake?")) run(() => reviewListing({ id: listing.id, decision: "fake", units: Number(units) })); }}>Verify fake</Button></>}</div>{message && <p role="status" className="break-words text-sm">{message}</p>}</article>;
}
function ReportReview({ report, listing, refresh }: { report: ListingReport; listing: Listing | undefined; refresh: () => Promise<void> }) {
  const { busy, message, run } = useAction(refresh);
  return <article className="space-y-2 rounded-md border bg-card p-3"><h3 className="font-semibold">{listing?.title ?? report.listing_id}</h3><p className="text-sm">{report.reason.replaceAll("_", " ")} · {report.status}</p><p className="break-words text-sm">{report.details}</p>{report.status === "pending" && listing && <div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={() => run(() => reviewListing({ id: listing.id, reportId: report.id, decision: "hide", units: listing.available_units ?? 0 }))}>Uphold · keep hidden</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => reviewListing({ id: listing.id, reportId: report.id, decision: "dismiss", units: listing.available_units ?? 0 }))}>Dismiss report</Button></div>}{message && <p role="status" className="break-words text-sm">{message}</p>}</article>;
}
function RefundReview({ request, listing, refresh }: { request: RefundRequest; listing: Listing | undefined; refresh: () => Promise<void> }) {
  const [notes, setNotes] = useState(request.review_notes ?? ""); const [reference, setReference] = useState(""); const [eligibilityConfirmed, setEligibilityConfirmed] = useState(false); const { busy, message, run } = useAction(refresh);
  const submit = (status: "approved" | "declined" | "paid") => run(() => reviewRefund({ id: request.id, status, notes, paymentReference: reference, eligibilityConfirmed: status === "approved" ? eligibilityConfirmed : request.eligibility_confirmed === true }));
  return <article className="space-y-2 rounded-md border bg-card p-3"><h3 className="font-semibold">{listing?.title ?? request.listing_id}</h3><p className="text-sm capitalize">{request.reason.replaceAll("_", " ")} · {request.status}</p><p className="break-words text-sm">{request.details}</p><p className="text-sm"><a className="text-primary underline" href={`tel:${request.contact_phone}`}>{request.contact_phone}</a> · Payment: {request.payment_reference}</p><p className="text-sm">{isRefundableReason(request.reason) ? "Refund only if an eligible paid service was not unlocked after payment verification and a manual retry." : "This request reason is not eligible for a refund."}</p>{(request.status === "pending" || request.status === "approved") && <><label className="block text-sm">Review notes<textarea className="field" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>{request.status === "pending" && <><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={eligibilityConfirmed} onChange={(e) => setEligibilityConfirmed(e.target.checked)} className="mt-1" /><span>I verified the payment and confirmed the paid service was not unlocked, including a manual retry.</span></label><div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy || !isRefundableReason(request.reason) || !eligibilityConfirmed} onClick={() => submit("approved")}>Approve refund</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => submit("declined")}>Decline</Button></div></>}{request.status === "approved" && <><label className="block text-sm">Actual refund payment reference<input className="field" maxLength={120} value={reference} onChange={(e) => setReference(e.target.value)} /></label><div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy || !reference.trim()} onClick={() => { if (window.confirm("Confirm the money has already been returned to the renter?")) submit("paid"); }}>Record money returned</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => submit("declined")}>Decline</Button></div></>}</>}{request.refund_payment_reference && <p className="text-sm">Refund payment: {request.refund_payment_reference}</p>}{message && <p role="status" className="break-words text-sm">{message}</p>}</article>;
}
