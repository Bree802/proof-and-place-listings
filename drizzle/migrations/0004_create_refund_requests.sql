CREATE TABLE public.refund_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 listing_id uuid NOT NULL REFERENCES public.listings(id),
 reason text NOT NULL CHECK (reason IN ('suspected_fake', 'no_available_units')),
 contact_phone text NOT NULL CHECK (contact_phone ~ '^\+?[0-9]{9,14}$'),
 payment_reference text NOT NULL CHECK (length(trim(payment_reference)) BETWEEN 1 AND 120),
 details text CHECK (length(details) <= 500),
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'paid')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT (listing_id, reason, contact_phone, payment_reference, details) ON public.refund_requests TO anon, authenticated;
GRANT ALL ON public.refund_requests TO service_role;
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Renters can request pending refunds" ON public.refund_requests FOR INSERT TO anon, authenticated WITH CHECK (status = 'pending');
COMMENT ON TABLE public.refund_requests IS 'Private renter requests for listing-access payment refunds. Submission is not eligibility confirmation or money movement; fake listings require personal verification by Brenda.';