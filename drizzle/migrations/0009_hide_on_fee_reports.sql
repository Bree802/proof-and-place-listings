CREATE OR REPLACE FUNCTION public.hide_outdated_listing() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.reason IN ('units_not_updated','viewing_fee','payment_before_viewing') THEN UPDATE public.listings SET review_required=true WHERE id=NEW.listing_id; END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.review_listing(_listing_id uuid,_report_id uuid,_decision text,_units integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF _decision NOT IN ('restore','hide','fake','dismiss') OR _units IS NULL OR _units<0 THEN RAISE EXCEPTION 'Invalid review'; END IF;
PERFORM 1 FROM public.listings WHERE id=_listing_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
IF _report_id IS NOT NULL AND _report_id<>'00000000-0000-0000-0000-000000000000'::uuid THEN UPDATE public.reports SET status=CASE WHEN _decision IN ('restore','dismiss') THEN 'dismissed' ELSE 'upheld' END,reviewed_at=now(),reviewed_by=auth.uid() WHERE id=_report_id AND listing_id=_listing_id; IF NOT FOUND THEN RAISE EXCEPTION 'Report not found'; END IF; END IF;
IF _decision='dismiss' THEN RETURN; END IF;
IF _decision='restore' AND EXISTS(SELECT 1 FROM public.reports WHERE listing_id=_listing_id AND reason IN ('units_not_updated','viewing_fee','payment_before_viewing') AND status='pending') THEN RAISE EXCEPTION 'Review all pending reports before restoring'; END IF;
UPDATE public.listings SET available_units=_units,review_required=(_decision='hide'),verified_fake=(_decision='fake') WHERE id=_listing_id;
END $$;