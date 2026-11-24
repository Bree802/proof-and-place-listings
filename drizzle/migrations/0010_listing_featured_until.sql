ALTER TABLE public.listings ADD COLUMN featured_until timestamptz;
COMMENT ON COLUMN public.listings.featured_until IS 'Paid Reels feature end date; set only by administrators/payment processing.';