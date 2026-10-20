ALTER TABLE public.listings ADD COLUMN area text;
ALTER TABLE public.listings ADD CONSTRAINT listings_area_length CHECK (area IS NULL OR char_length(btrim(area)) BETWEEN 1 AND 120);
CREATE FUNCTION public.normalize_listing_area() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF NEW.area IS NOT NULL THEN NEW.area := lower(regexp_replace(btrim(NEW.area), '\s+', ' ', 'g')); END IF; RETURN NEW; END; $$;
CREATE TRIGGER normalize_listing_area BEFORE INSERT OR UPDATE OF area ON public.listings FOR EACH ROW EXECUTE FUNCTION public.normalize_listing_area();
CREATE INDEX listings_area_created_at_idx ON public.listings (area, created_at DESC);
COMMENT ON COLUMN public.listings.area IS 'Canonical lowercase neighbourhood/area for opted-in in-site house hunting alerts; older listings may have no area.';