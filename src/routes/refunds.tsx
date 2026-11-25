import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { RefundRequestForm } from "@/components/refund-request-form";
import { RenterSafetyNote } from "@/components/renter-safety-note";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/refunds")({ head: () => ({ meta: [{ title: "Request a refund — Keja Direct" }, { name: "description", content: "Request a refund when you paid but the service was not unlocked." }, { property: "og:title", content: "Request a refund — Keja Direct" }, { property: "og:description", content: "Private renter refund requests for Brenda's review." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: Refunds });
function Refunds() {
  const [id, setId] = useState("");
  return <main className="mx-auto max-w-md space-y-4 p-4"><p className="font-bold text-primary">Keja Direct</p><h1 className="text-2xl font-bold">Request a refund</h1><RenterSafetyNote /><label className="block text-sm">Listing reference<input className="field" value={id} onChange={(e) => setId(e.target.value.trim())} /></label><RefundRequestForm key={id} listingId={id} /><Button asChild variant="link"><Link to="/listings">Back to listings</Link></Button></main>;
}