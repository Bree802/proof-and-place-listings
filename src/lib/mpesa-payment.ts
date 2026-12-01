export const PAYMENT_POLL_INTERVAL_MS = 3_000;
export const PAYMENT_POLL_TIMEOUT_MS = 90_000;

export const MPESA_PLANS = {
  TENANT_UNLOCK: {
    label: "Tenant Contact Unlock",
    shortLabel: "Unlock all host contacts",
    amountKsh: 50,
    durationLabel: "30 days",
    expiryField: "contact_unlock_expires_at",
    successMessage: "Payment confirmed. All host contacts are unlocked for 30 days.",
  },
  HOST_FEATURED_REEL: {
    label: "Host Featured Reel",
    shortLabel: "Feature on Reels",
    amountKsh: 1000,
    durationLabel: "30 days",
    expiryField: "featured_reel_expires_at",
    successMessage: "Payment confirmed. Your Featured Reel boost is active for 30 days.",
  },
} as const;

export type MpesaPlanType = keyof typeof MPESA_PLANS;
export type AppwriteUserRole = "tenant" | "host";
export type PaymentProfile = {
  user_id?: string;
  Role?: AppwriteUserRole;
  contact_unlock_expires_at?: string | null;
  featured_reel_expires_at?: string | null;
};

export function newPaymentProfile(userId: string, role: AppwriteUserRole) {
  return {
    user_id: userId,
    Role: role,
    contact_unlock_expires_at: null,
    featured_reel_expires_at: null,
  };
}

/** Returns the backend-compatible Kenyan MSISDN, or null for invalid input. */
export function normalizeKenyanPhone(input: string): string | null {
  const cleaned = input.replace(/[\s-]/g, "").replace(/^\+/, "");
  const local = /^(07|01)\d{8}$/.test(cleaned) ? `254${cleaned.slice(1)}` : cleaned;
  return /^254(7|1)\d{8}$/.test(local) ? local : null;
}

export function isExpiryActive(value: string | null | undefined, now: Date = new Date()): boolean {
  if (!value) return false;
  const expiresAt = new Date(value).getTime();
  return Number.isFinite(expiresAt) && expiresAt > now.getTime();
}

export function hasActivePlan(
  profile: PaymentProfile | null | undefined,
  planType: MpesaPlanType,
  now: Date = new Date(),
): boolean {
  if (!profile) return false;
  return isExpiryActive(profile[MPESA_PLANS[planType].expiryField], now);
}
