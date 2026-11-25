ALTER TABLE public.listings
  ADD COLUMN deposit_ksh integer,
  ADD COLUMN amenities text,
  ADD COLUMN secondary_phone text;

ALTER TABLE public.listings
  ADD CONSTRAINT listings_deposit_ksh_nonnegative CHECK (deposit_ksh IS NULL OR deposit_ksh >= 0),
  ADD CONSTRAINT listings_amenities_length CHECK (amenities IS NULL OR char_length(amenities) <= 1000),
  ADD CONSTRAINT listings_secondary_phone_length CHECK (secondary_phone IS NULL OR char_length(secondary_phone) <= 20);

COMMENT ON COLUMN public.listings.area IS 'Canonical host-entered location, for example ngara, nairobi; used by area alerts and renter location search.';