CREATE OR REPLACE FUNCTION public.review_listing(_listing_id uuid,_report_id uuid,_decision text,_units integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF _decision NOT IN ('restore','hide','fake','dismiss') OR _units IS NULL OR _units<0 THEN RAISE EXCEPTION 'Invalid review'; END IF;
PERFORM 1 FROM public.listings WHERE id=_listing_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
IF _report_id IS NOT NULL AND _report_id<>'00000000-0000-0000-0000-000000000000'::uuid THEN UPDATE public.reports SET status=CASE WHEN _decision IN ('restore','dismiss') THEN 'dismissed' ELSE 'upheld' END,reviewed_at=now(),reviewed_by=auth.uid() WHERE id=_report_id AND listing_id=_listing_id; IF NOT FOUND THEN RAISE EXCEPTION 'Report not found'; END IF; END IF;
IF _decision='dismiss' THEN RETURN; END IF;
IF _decision='restore' AND EXISTS(SELECT 1 FROM public.reports WHERE listing_id=_listing_id AND reason='units_not_updated' AND status='pending') THEN RAISE EXCEPTION 'Review all pending availability reports before restoring'; END IF;
UPDATE public.listings SET available_units=_units,review_required=(_decision='hide'),verified_fake=(_decision='fake') WHERE id=_listing_id;
END $$;
CREATE OR REPLACE FUNCTION public.review_refund(_request_id uuid,_status text,_notes text,_payment_reference text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.refund_requests; l public.listings; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
SELECT * INTO r FROM public.refund_requests WHERE id=_request_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
SELECT * INTO l FROM public.listings WHERE id=r.listing_id;
IF _status NOT IN ('approved','declined','paid') OR r.status='paid' THEN RAISE EXCEPTION 'Invalid refund transition'; END IF;
IF _status IN ('approved','paid') AND NOT COALESCE(l.verified_fake OR l.available_units=0,false) THEN RAISE EXCEPTION 'Personally verify the listing as fake or confirm zero units before approving'; END IF;
IF _status='paid' AND (r.status<>'approved' OR nullif(trim(_payment_reference),'') IS NULL) THEN RAISE EXCEPTION 'Approve first and provide the actual refund payment reference'; END IF;
UPDATE public.refund_requests SET status=_status,review_notes=left(_notes,500),reviewed_at=now(),reviewed_by=auth.uid(),refund_payment_reference=CASE WHEN _status='paid' THEN trim(_payment_reference) ELSE NULL END WHERE id=_request_id;
END $$;