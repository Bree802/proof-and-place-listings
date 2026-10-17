ALTER TABLE public.listings ADD COLUMN video_path text;
ALTER TABLE public.listings ALTER COLUMN photo_path DROP NOT NULL;
COMMENT ON COLUMN public.listings.photo_path IS 'DEPRECATED: replaced by video_path';