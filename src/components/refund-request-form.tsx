import { useId, useState } from "react";
import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { refundRequestSchema } from "@/lib/refund-request";

export function RefundRequestForm({ listingId }: { listingId: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("suspected_fake");
  const [phone, setPhone] = useState("");
  const [reference, setReference] = useState("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = refundRequestSchema.safeParse({ listing_id: listingId, reason, contact_phone: phone, payment_reference: reference, details });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your request details.");
      return;
    }
    setSending(true);
    try {
      const { error: saveError } = await supabase.from("refund_requests").insert(parsed.data);
      if (saveError) throw saveError;
      setSent(true);
    } catch {
      setError("Your refund request could not be submitted. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (sent) return <p role="status" className="pt-2 text-sm text-primary">Refund request received — awaiting Brenda’s review. No money has been returned yet.</p>;
  return <>
    <Button type="button" variant="outline" size="sm" className="mt-2" aria-expanded={open} aria-controls={`${id}-form`} onClick={() => setOpen(!open)} disabled={sending}>
      <Undo2 aria-hidden="true" /> Request refund
    </Button>
    {open && <form id={`${id}-form`} onSubmit={send} className="mt-3 space-y-3 border-t pt-3">
      <h2 className="font-semibold">Listing-access refund</h2>
      <p className="text-sm text-muted-foreground">Refunds cover listings Brenda personally verifies as fake, or listings with no available units. All requests require review.</p>
      <fieldset disabled={sending} className="space-y-3">
        <legend className="mb-2 font-medium">Reason</legend>
        <label className="flex items-start gap-2"><input type="radio" name={`${id}-reason`} value="suspected_fake" checked={reason === "suspected_fake"} onChange={(e) => setReason(e.target.value)} className="mt-1" /><span>I believe this listing is fake — request verification</span></label>
        <label className="flex items-start gap-2"><input type="radio" name={`${id}-reason`} value="no_available_units" checked={reason === "no_available_units"} onChange={(e) => setReason(e.target.value)} className="mt-1" /><span>No remaining available units</span></label>
        <label className="block"><span>Contact phone number</span><input className="field" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></label>
        <label className="block"><span>Listing-access payment reference</span><input className="field" required maxLength={120} value={reference} onChange={(e) => setReference(e.target.value)} /></label>
        <label className="block"><span>Details (optional)</span><textarea className="field" rows={2} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} /></label>
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={sending}>{sending ? "Sending…" : "Submit refund request"}</Button>
        <Button type="button" size="sm" variant="ghost" disabled={sending} onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>}
  </>;
}