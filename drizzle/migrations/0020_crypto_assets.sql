CREATE TABLE public.crypto_assets (
  symbol text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  chain text,
  contract text,
  enabled boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 1000,
  price_usd numeric,
  open24h numeric,
  vol_usd numeric,
  updated_at timestamptz
);
GRANT SELECT ON public.crypto_assets TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.crypto_assets TO authenticated;
GRANT ALL ON public.crypto_assets TO service_role;
ALTER TABLE public.crypto_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read enabled" ON public.crypto_assets FOR SELECT TO anon, authenticated USING (enabled OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin insert" ON public.crypto_assets FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update" ON public.crypto_assets FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete" ON public.crypto_assets FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));