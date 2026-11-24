import { isPublicListing, type Availability } from "@/lib/availability";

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
