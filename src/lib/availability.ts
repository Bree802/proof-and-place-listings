import { z } from "zod";

export const unitsSchema = z.number().int().min(0).max(2147483647);
export type Availability = { available_units: number | null; review_required: boolean; verified_fake: boolean };
export const isPublicListing = (listing: Availability) => listing.available_units !== null && listing.available_units > 0 && !listing.review_required && !listing.verified_fake;
export const needsAvailabilityReview = (reason: string) => ["units_not_updated", "viewing_fee", "payment_before_viewing"].includes(reason);
