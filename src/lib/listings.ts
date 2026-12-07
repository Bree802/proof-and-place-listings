export type ListingType = "house" | "shop";

export type Listing = {
  id: string;
  title: string;
  owner_id: string | null;
  available_units: number | null;
  area: string | null;
  type: ListingType;
  rent_ksh: number;
  deposit_ksh: number | null;
  amenities: string | null;
  phone: string | null;
  secondary_phone: string | null;
  video_path: string | null;
  latitude: number;
  longitude: number;
  accuracy_m: number;
  capture_code: string;
  created_at: string;
  availability_updated_at: string | null;
  review_required: boolean;
  verified_fake: boolean;
  featured_until: string | null;
};

export type ListingReport = {
  id: string;
  listing_id: string;
  reason: "viewing_fee" | "payment_before_viewing" | "units_not_updated";
  details: string | null;
  status: "pending" | "upheld" | "dismissed";
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

export type RefundRequest = {
  id: string;
  listing_id: string;
  reason: string;
  contact_phone: string;
  payment_reference: string;
  details: string | null;
  status: "pending" | "approved" | "declined" | "paid";
  created_at: string;
  review_notes: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  refund_payment_reference: string | null;
  eligibility_confirmed: boolean;
};
