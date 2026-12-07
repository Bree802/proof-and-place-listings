import { callListingApi } from "@/lib/appwrite-api";
import type { Listing, ListingReport, RefundRequest } from "@/lib/listings";

function listingFromDocument(document: Omit<Listing, "id"> & { $id: string }): Listing {
  const { $id, ...fields } = document;
  return { ...fields, id: $id };
}

export async function getPublicListings(): Promise<Listing[]> {
  const documents = await callListingApi<Array<Omit<Listing, "id"> & { $id: string }>>({
    action: "publicListings",
  });
  return documents.map(listingFromDocument);
}

export async function getAreaAlertListings(
  areas: string[],
  since: string,
): Promise<Listing[]> {
  const documents = await callListingApi<Array<Omit<Listing, "id"> & { $id: string }>>({
    action: "areaAlerts",
    areas,
    since,
  });
  return documents.map(listingFromDocument);
}

export async function createReport(input: {
  listing_id: string;
  reason: ListingReport["reason"];
  details: string | null;
}): Promise<void> {
  await callListingApi({ action: "createReport", ...input });
}

export async function createRefundRequest(input: {
  listing_id: string;
  reason: string;
  contact_phone: string;
  payment_reference: string;
  details: string | null;
}): Promise<void> {
  await callListingApi({ action: "createRefundRequest", ...input });
}

export function createListing(input: Record<string, unknown>): Promise<{ id: string }> {
  return callListingApi({ action: "createListing", listing: input });
}
