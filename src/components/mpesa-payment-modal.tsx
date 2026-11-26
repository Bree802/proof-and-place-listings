import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { MpesaPaymentController } from "@/hooks/use-mpesa-payment";

export function MpesaPaymentModal({ payment }: { payment: MpesaPaymentController }) {
  if (!payment.plan) return null;
  const { plan, stage } = payment;
  const busy = stage === "sending" || stage === "waiting";

  return (
    <Dialog
      open={payment.open}
      onOpenChange={(open) => {
        if (!open) payment.close();
      }}
    >
      <DialogContent className="max-w-sm" aria-describedby="mpesa-payment-description">
        <DialogHeader>
          <DialogTitle>{plan.label}</DialogTitle>
          <DialogDescription id="mpesa-payment-description">
            KSh {plan.amountKsh.toLocaleString("en-KE")} for {plan.durationLabel}. Pay with M-Pesa
            on your Kenyan phone number.
          </DialogDescription>
        </DialogHeader>

        {stage === "success" ? (
          <div className="space-y-4" role="status">
            <p className="rounded-md border border-primary/30 bg-primary/10 p-3 text-sm font-medium text-primary">
              Payment confirmed. Your access is unlocked now.
            </p>
            <Button className="w-full" onClick={payment.close}>
              Done
            </Button>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void payment.submit();
            }}
          >
            <label className="block text-sm font-medium">
              M-Pesa phone number
              <input
                className="field"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                disabled={busy}
                value={payment.phone}
                onChange={(event) => payment.setPhone(event.target.value)}
                placeholder="0712 345 678 or 0112 345 678"
                aria-label="M-Pesa phone number"
              />
            </label>

            {(stage === "waiting" || stage === "sending") && (
              <p className="rounded-md border bg-card p-3 text-sm" role="status" aria-live="polite">
                {stage === "sending"
                  ? "Sending the M-Pesa prompt…"
                  : "Check your phone and enter your M-Pesa PIN. We’ll confirm your payment automatically."}
              </p>
            )}
            {stage === "timeout" && (
              <div className="space-y-3 rounded-md border bg-card p-3 text-sm" role="status">
                <p>
                  We haven’t received confirmation yet. Don’t pay again. If you entered your PIN,
                  check the payment status once more.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => void payment.checkAgain()}
                >
                  Check payment status again
                </Button>
              </div>
            )}
            {payment.error && (
              <p
                role="alert"
                className="break-words rounded-md bg-destructive/10 p-3 text-sm text-destructive"
              >
                {payment.error}
              </p>
            )}

            {stage !== "timeout" && (
              <Button type="submit" className="w-full" disabled={busy}>
                {stage === "sending"
                  ? "Sending prompt…"
                  : stage === "waiting"
                    ? "Waiting for M-Pesa confirmation…"
                    : `Pay KSh ${plan.amountKsh.toLocaleString("en-KE")} with M-Pesa`}
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              Only enter your PIN on the official M-Pesa prompt on your phone. Keja Direct will
              never ask for your PIN.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
