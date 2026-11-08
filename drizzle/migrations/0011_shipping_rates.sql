CREATE TABLE public.shipping_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  direction text NOT NULL DEFAULT 'export' CHECK (direction IN ('import','export')),
  country_fa text NOT NULL,
  country_en text NOT NULL,
  eta_min integer NOT NULL DEFAULT 7 CHECK (eta_min >= 0),
  eta_max integer NOT NULL DEFAULT 14 CHECK (eta_max >= eta_min),
  cost_toman numeric CHECK (cost_toman IS NULL OR cost_toman >= 0),
  note_fa text,
  note_en text,
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shipping_rates TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shipping_rates TO authenticated;
GRANT ALL ON public.shipping_rates TO service_role;
ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active" ON public.shipping_rates FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin insert" ON public.shipping_rates FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update" ON public.shipping_rates FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete" ON public.shipping_rates FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));