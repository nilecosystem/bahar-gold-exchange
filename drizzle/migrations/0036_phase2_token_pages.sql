ALTER TABLE public.tokens ADD COLUMN contract_status text NOT NULL DEFAULT 'not_deployed' CHECK (contract_status IN ('not_deployed','deployed','verified'));
GRANT SELECT (contract_status) ON public.tokens TO anon, authenticated;

CREATE TABLE public.roadmap_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id uuid REFERENCES public.tokens(id) ON DELETE CASCADE,
  title_fa text NOT NULL DEFAULT '',
  title_en text NOT NULL,
  body_fa text,
  body_en text,
  period_fa text,
  period_en text,
  status text NOT NULL DEFAULT 'tba' CHECK (status IN ('done','in_progress','planned','tba')),
  visible boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.roadmap_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.roadmap_items TO authenticated;
GRANT ALL ON public.roadmap_items TO service_role;
ALTER TABLE public.roadmap_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read visible" ON public.roadmap_items FOR SELECT TO anon, authenticated
  USING (public.has_role(auth.uid(),'admin') OR (visible AND (token_id IS NULL OR EXISTS (SELECT 1 FROM public.tokens t WHERE t.id = token_id AND t.visible))));
CREATE POLICY "admin insert" ON public.roadmap_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.roadmap_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete" ON public.roadmap_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

INSERT INTO public.roadmap_items (token_id, title_fa, title_en, body_fa, body_en, status, visible, sort)
SELECT t.id, li.title_fa, li.title_en, li.body_fa, li.body_en,
  CASE li.status WHEN 'live' THEN 'done' WHEN 'progress' THEN 'in_progress' ELSE 'tba' END, li.visible, li.sort
FROM public.landing_items li CROSS JOIN LATERAL (SELECT id FROM public.tokens WHERE symbol = 'NILE' LIMIT 1) t
WHERE li.section = 'roadmap';

CREATE TABLE public.token_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id uuid REFERENCES public.tokens(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'whitepaper' CHECK (kind IN ('whitepaper','litepaper','tokenomics','roadmap','audit','legal','other')),
  title_fa text NOT NULL DEFAULT '',
  title_en text NOT NULL,
  summary_fa text,
  summary_en text,
  url text CHECK (url IS NULL OR url ~ '^https://'),
  version text,
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  sort int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT published OR url IS NOT NULL)
);
GRANT SELECT ON public.token_documents TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.token_documents TO authenticated;
GRANT ALL ON public.token_documents TO service_role;
ALTER TABLE public.token_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read published" ON public.token_documents FOR SELECT TO anon, authenticated
  USING (public.has_role(auth.uid(),'admin') OR (published AND (token_id IS NULL OR EXISTS (SELECT 1 FROM public.tokens t WHERE t.id = token_id AND t.visible))));
CREATE POLICY "admin insert" ON public.token_documents FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.token_documents FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete" ON public.token_documents FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.token_documents_stamp() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.published AND (TG_OP = 'INSERT' OR NOT OLD.published) THEN NEW.published_at := now(); END IF;
  IF NOT NEW.published THEN NEW.published_at := NULL; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER token_documents_stamp BEFORE INSERT OR UPDATE ON public.token_documents FOR EACH ROW EXECUTE FUNCTION public.token_documents_stamp();

CREATE TABLE public.waitlist_regions (
  key text PRIMARY KEY CHECK (key ~ '^[a-z_]{2,30}$'),
  name_fa text NOT NULL,
  name_en text NOT NULL,
  open boolean NOT NULL DEFAULT false,
  sort int NOT NULL DEFAULT 0
);
GRANT SELECT ON public.waitlist_regions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.waitlist_regions TO authenticated;
GRANT ALL ON public.waitlist_regions TO service_role;
ALTER TABLE public.waitlist_regions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read" ON public.waitlist_regions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert" ON public.waitlist_regions FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.waitlist_regions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete" ON public.waitlist_regions FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));
INSERT INTO public.waitlist_regions (key, name_fa, name_en, sort) VALUES
 ('europe','اروپا','Europe',1), ('asia','آسیا','Asia',2), ('africa','آفریقا','Africa',3);

CREATE TABLE public.token_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  token_id uuid NOT NULL REFERENCES public.tokens(id) ON DELETE CASCADE,
  region text NOT NULL REFERENCES public.waitlist_regions(key),
  country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, token_id)
);
COMMENT ON TABLE public.token_waitlist IS 'Interest registration only. Never grants purchase eligibility or presale access; eligibility is decided separately.';
GRANT SELECT, INSERT, DELETE ON public.token_waitlist TO authenticated;
GRANT ALL ON public.token_waitlist TO service_role;
ALTER TABLE public.token_waitlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.token_waitlist FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own insert" ON public.token_waitlist FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own or admin delete" ON public.token_waitlist FOR DELETE TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.guard_token_waitlist() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  NEW.user_id := auth.uid();
  NEW.created_at := now();
  IF NEW.user_id IS NULL THEN RAISE EXCEPTION 'WAITLIST_AUTH'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.waitlist_regions WHERE key = NEW.region AND open) THEN
    RAISE EXCEPTION 'WAITLIST_REGION_CLOSED';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tokens WHERE id = NEW.token_id AND visible AND status <> 'retired') THEN
    RAISE EXCEPTION 'WAITLIST_TOKEN_UNAVAILABLE';
  END IF;
  IF EXISTS (SELECT 1 FROM public.geo_rules WHERE country_code = NEW.country_code AND status = 'blocked') THEN
    RAISE EXCEPTION 'WAITLIST_COUNTRY_RESTRICTED';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER token_waitlist_guard BEFORE INSERT ON public.token_waitlist FOR EACH ROW EXECUTE FUNCTION public.guard_token_waitlist();

CREATE OR REPLACE FUNCTION public.token_waitlist_counts() RETURNS TABLE(token_id uuid, region text, total bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT w.token_id, w.region, count(*) FROM public.token_waitlist w
  WHERE public.has_role(auth.uid(),'admin') GROUP BY w.token_id, w.region
$$;
REVOKE ALL ON FUNCTION public.token_waitlist_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.token_waitlist_counts() TO authenticated;

ALTER TABLE public.geo_rules
  ADD COLUMN sort int NOT NULL DEFAULT 0,
  ADD COLUMN legal_approved boolean NOT NULL DEFAULT false,
  ADD COLUMN legal_reference text,
  ADD COLUMN legal_approved_at timestamptz,
  ADD COLUMN sale_enabled boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.guard_geo_rules() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.legal_approved AND coalesce(btrim(NEW.legal_reference), '') = '' THEN
    RAISE EXCEPTION 'GEO_LEGAL_REFERENCE_REQUIRED';
  END IF;
  IF NEW.legal_approved AND (TG_OP = 'INSERT' OR NOT OLD.legal_approved) THEN NEW.legal_approved_at := now(); END IF;
  IF NOT NEW.legal_approved THEN NEW.legal_approved_at := NULL; END IF;
  IF TG_OP = 'UPDATE' AND NEW.sale_enabled AND OLD.sale_enabled
     AND (NEW.status <> 'allowed' OR NOT NEW.legal_approved) THEN
    NEW.sale_enabled := false;
  END IF;
  IF NEW.sale_enabled AND (NEW.status <> 'allowed' OR NOT NEW.legal_approved) THEN
    RAISE EXCEPTION 'GEO_SALE_BLOCKED: country must be allowed and legally approved';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER geo_rules_guard BEFORE INSERT OR UPDATE ON public.geo_rules FOR EACH ROW EXECUTE FUNCTION public.guard_geo_rules();

CREATE TRIGGER roadmap_items_audit AFTER INSERT OR UPDATE OR DELETE ON public.roadmap_items FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER token_documents_audit AFTER INSERT OR UPDATE OR DELETE ON public.token_documents FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER waitlist_regions_audit AFTER INSERT OR UPDATE OR DELETE ON public.waitlist_regions FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();

COMMENT ON COLUMN public.landing_settings.contract_address IS 'DEPRECATED: replaced by tokens.contract_address';
COMMENT ON COLUMN public.landing_settings.contract_public IS 'DEPRECATED: replaced by tokens.contract_public';
COMMENT ON COLUMN public.landing_settings.contract_network IS 'DEPRECATED: replaced by tokens.network';