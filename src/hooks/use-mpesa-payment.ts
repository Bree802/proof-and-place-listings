import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { appwriteFunctions, TRIGGER_MPESA_FUNCTION_ID } from "@/integrations/appwrite/client";
import { useAppwriteAccount } from "@/components/appwrite-account-context";
import {
  hasActivePlan,
  MPESA_PLANS,
  normalizeKenyanPhone,
  PAYMENT_POLL_INTERVAL_MS,
  PAYMENT_POLL_TIMEOUT_MS,
  type MpesaPlanType,
} from "@/lib/mpesa-payment";

export type MpesaPaymentStage = "idle" | "sending" | "waiting" | "success" | "timeout" | "error";

type ExecutionResult = { success?: boolean; message?: string };
const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function executionResult(body: string): ExecutionResult {
  try {
    return JSON.parse(body) as ExecutionResult;
  } catch {
    return { success: false, message: "The payment service returned an unreadable response." };
  }
}

export function useMpesaPayment() {
  const { userId, ready, requireUserId, refreshProfile } = useAppwriteAccount();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [planType, setPlanType] = useState<MpesaPlanType | null>(null);
  const [phone, setPhone] = useState("");
  const [stage, setStage] = useState<MpesaPaymentStage>("idle");
  const [error, setError] = useState("");
  const generation = useRef(0);
  const payingUserId = useRef<string | null>(null);

  useEffect(
    () => () => {
      generation.current += 1;
    },
    [],
  );

  const start = useCallback(
    async (nextPlan: MpesaPlanType) => {
      generation.current += 1;
      try {
        const userid = await requireUserId();
        payingUserId.current = userid;
        setPlanType(nextPlan);
        setPhone("");
        setError("");
        setStage("idle");
        setOpen(true);
      } catch {
        sessionStorage.setItem("keja-direct:pending-payment", nextPlan);
        sessionStorage.setItem("keja-direct:payment-return", window.location.pathname);
        await navigate({ to: "/appwrite-auth" });
      }
    },
    [navigate, requireUserId],
  );

  useEffect(() => {
    if (!ready || !userId) return;
    const pending = sessionStorage.getItem("keja-direct:pending-payment");
    const returnTo = sessionStorage.getItem("keja-direct:payment-return");
    if (
      (pending === "TENANT_UNLOCK" || pending === "HOST_FEATURED_REEL") &&
      returnTo === window.location.pathname
    ) {
      sessionStorage.removeItem("keja-direct:pending-payment");
      sessionStorage.removeItem("keja-direct:payment-return");
      void start(pending);
    }
  }, [ready, start, userId]);

  const close = useCallback(() => {
    generation.current += 1;
    setOpen(false);
    setStage("idle");
    setError("");
  }, []);

  const pollForConfirmation = useCallback(
    async (userid: string, plan: MpesaPlanType, requestGeneration: number) => {
      const startedAt = Date.now();
      setStage("waiting");
      while (Date.now() - startedAt < PAYMENT_POLL_TIMEOUT_MS) {
        await wait(PAYMENT_POLL_INTERVAL_MS);
        if (generation.current !== requestGeneration) return;
        const profile = await refreshProfile(userid);
        if (generation.current !== requestGeneration) return;
        if (hasActivePlan(profile, plan)) {
          setStage("success");
          toast.success(MPESA_PLANS[plan].successMessage);
          return;
        }
      }
      if (generation.current === requestGeneration) setStage("timeout");
    },
    [refreshProfile],
  );

  const submit = useCallback(async () => {
    if (!planType) return;
    const phoneNumber = normalizeKenyanPhone(phone);
    if (!phoneNumber) {
      setError("Enter a valid Kenyan M-Pesa number starting with 07 or 01.");
      setStage("error");
      return;
    }

    const requestGeneration = ++generation.current;
    setError("");
    setStage("sending");
    try {
      const userid = await requireUserId();
      payingUserId.current = userid;
      const execution = await appwriteFunctions.createExecution(
        TRIGGER_MPESA_FUNCTION_ID,
        JSON.stringify({ userid, planType, phoneNumber }),
        false,
      );
      const result = executionResult(execution.responseBody);
      if (!result.success)
        throw new Error(result.message || "The M-Pesa prompt could not be sent.");
      await pollForConfirmation(userid, planType, requestGeneration);
    } catch (caught) {
      if (generation.current !== requestGeneration) return;
      setError(
        caught instanceof Error
          ? caught.message
          : "The M-Pesa prompt could not be sent. Try again.",
      );
      setStage("error");
    }
  }, [phone, planType, pollForConfirmation, requireUserId]);

  const checkAgain = useCallback(async () => {
    if (!planType || !payingUserId.current) return;
    const requestGeneration = ++generation.current;
    setError("");
    try {
      await pollForConfirmation(payingUserId.current, planType, requestGeneration);
    } catch (caught) {
      if (generation.current !== requestGeneration) return;
      setError(
        caught instanceof Error
          ? caught.message
          : "Payment status could not be checked. Try again.",
      );
      setStage("error");
    }
  }, [planType, pollForConfirmation]);

  return {
    open,
    planType,
    plan: planType ? MPESA_PLANS[planType] : null,
    phone,
    setPhone,
    stage,
    error,
    start,
    close,
    submit,
    checkAgain,
  };
}

export type MpesaPaymentController = ReturnType<typeof useMpesaPayment>;
