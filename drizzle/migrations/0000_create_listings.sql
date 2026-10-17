CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  type text NOT NULL CHECK (type IN ('house','shop')),
  rent_ksh integer NOT NULL CHECK (rent_ksh >= 0),
  phone text NOT NULL CHECK (char_length(phone) BETWEEN 9 AND 15),
  photo_path text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  accuracy_m double precision NOT NULL CHECK (accuracy_m <= 50),
  capture_code text NOT NULL CHECK (capture_code ~ '^[0-9]{4}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION public.listings_force_server_time()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.created_at := now(); RETURN NEW; END; $$;
CREATE TRIGGER listings_server_time BEFORE INSERT ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.listings_force_server_time();
GRANT SELECT, INSERT ON public.listings TO anon, authenticated;
GRANT ALL ON public.listings TO service_role;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read listings" ON public.listings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can add listings" ON public.listings FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Anyone can upload listing photos" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'listing-photos');