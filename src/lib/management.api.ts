import { callListingApi } from "@/lib/appwrite-api";
import type { Listing, ListingReport, RefundRequest } from "@/lib/listings";

export type ManagementData = {
  admin: boolean;
  userId: string;
  listings: Listing[];
  reports: ListingReport[];
  refunds: RefundRequest[];
};

type IdentifiedDocument<T> = T & { $id: string };

function withDocumentId<T extends { $id: string }>(document: T): Omit<T, "$id"> & { id: string } {
  const { $id, ...fields } = document;
  return { ...fields, id: $id };
}

export async function managementData(): Promise<ManagementData> {
  const result = await callListingApi<{
    admin: boolean;
    userId: string;
    listings: IdentifiedDocument<Omit<Listing, "id">>[];
    reports: IdentifiedDocument<Omit<ListingReport, "id">>[];
    refunds: IdentifiedDocument<Omit<RefundRequest, "id">>[];
  }>({ action: "managementData" });
  return {
    ...result,
    listings: result.listings.map(withDocumentId) as Listing[],
    reports: result.reports.map(withDocumentId) as ListingReport[],
    refunds: result.refunds.map(withDocumentId) as RefundRequest[],
  };
}

export function updateUnits(input: { id: string; units: number }): Promise<{ saved: true }> {
  return callListingApi({ action: "updateUnits", ...input });
}

export function reviewListing(input: {
  id: string;
  reportId?: string;
  decision: "restore" | "hide" | "fake" | "dismiss";
  units: number;
}): Promise<{ saved: true }> {
  return callListingApi({ action: "reviewListing", ...input });
}

export function reviewRefund(input: {
  id: string;
  status: "approved" | "declined" | "paid";
  notes: string;
  paymentReference: string;
  eligibilityConfirmed: boolean;
}): Promise<{ saved: true }> {
  return callListingApi({ action: "reviewRefund", ...input });
}

