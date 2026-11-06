ALTER TABLE public.refund_requests DROP CONSTRAINT IF EXISTS refund_requests_reason_check;
ALTER TABLE public.refund_requests ADD CONSTRAINT refund_requests_reason_check CHECK (reason IN ('suspected_fake','no_available_units','contact_unlock_not_received','featured_listing_not_received'));
COMMENT ON TABLE public.refund_requests IS 'Private requests for refunds of paid services (KSh 50 renter contact unlock, KSh 1000/month host featured reels) not unlocked after payment. Reasons suspected_fake and no_available_units are DEPRECATED and no longer refundable.';
CREATE OR REPLACE FUNCTION public.review_refund(_request_id uuid,_status text,_notes text,_payment_reference text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.refund_requests; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
SELECT * INTO r FROM public.refund_requests WHERE id=_request_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
IF _status NOT IN ('approved','declined','paid') OR r.status='paid' THEN RAISE EXCEPTION 'Invalid refund transition'; END IF;
IF _status IN ('approved','paid') AND r.reason NOT IN ('contact_unlock_not_received','featured_listing_not_received') THEN RAISE EXCEPTION 'Only paid services that were not unlocked are refundable'; END IF;
IF _status='paid' AND (r.status<>'approved' OR nullif(trim(_payment_reference),'') IS NULL) THEN RAISE EXCEPTION 'Approve first and provide the actual refund payment reference'; END IF;
UPDATE public.refund_requests SET status=_status,review_notes=left(_notes,500),reviewed_at=now(),reviewed_by=auth.uid(),refund_payment_reference=CASE WHEN _status='paid' THEN trim(_payment_reference) ELSE NULL END WHERE id=_request_id;
END $$;
REVOKE ALL ON FUNCTION public.review_refund(uuid,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.review_refund(uuid,text,text,text) TO authenticated;