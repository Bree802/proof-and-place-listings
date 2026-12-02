import { isPublicListing, type Availability } from "@/lib/availability";
import { hasActivePlan, type PaymentProfile } from "@/lib/mpesa-payment";

// Launch free period: listings uploaded before this moment are featured for free.
export const LAUNCH_AT = new Date("2026-12-01T00:00:00+03:00");
export const FREE_FEATURE_ENDS_AT = new Date("2027-01-01T00:00:00+03:00");
export const FEATURE_PRICE_KSH = 1000;

export type ReelCandidate = Availability & { created_at: string; featured_until: string | null };

export function isFeaturedInReels(listing: ReelCandidate, now: Date = new Date()): boolean {
  if (!isPublicListing(listing)) return false;
  const created = new Date(listing.created_at);
  if (created >= LAUNCH_AT && created < FREE_FEATURE_ENDS_AT) return true;
  return listing.featured_until !== null && new Date(listing.featured_until) > now;
}

export type ProfileReelCandidate = ReelCandidate & { owner_id: string | null };

/** Full listing details in Reels are available only while tenant contact access is active. */
export function canViewFullReelDetails(profile: PaymentProfile | null, now: Date = new Date()): boolean {
  return hasActivePlan(profile, "TENANT_UNLOCK", now);
}

/** A host's Appwrite profile can boost only that host's own listings. */
export function hasProfileReelBoost(
  listing: ProfileReelCandidate,
  userId: string | null,
  profile: PaymentProfile | null,
  now: Date = new Date(),
): boolean {
  return Boolean(
    userId &&
    listing.owner_id === userId &&
    isPublicListing(listing) &&
    hasActivePlan(profile, "HOST_FEATURED_REEL", now),
  );
}

export function prioritizeProfileReels<T extends ProfileReelCandidate>(
  listings: T[],
  userId: string | null,
  profile: PaymentProfile | null,
  now: Date = new Date(),
): T[] {
  return listings
    .map((listing, index) => ({
      listing,
      index,
      boosted: hasProfileReelBoost(listing, userId, profile, now),
    }))
    .sort((a, b) => Number(b.boosted) - Number(a.boosted) || a.index - b.index)
    .map(({ listing }) => listing);
}
