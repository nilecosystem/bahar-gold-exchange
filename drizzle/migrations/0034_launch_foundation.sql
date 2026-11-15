CREATE TABLE public.launch_controls (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  presale_sales_enabled boolean NOT NULL DEFAULT false,
  token_distribution_enabled boolean NOT NULL DEFAULT false,
  airdrop_claims_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.launch_controls TO anon, authenticated;
GRANT UPDATE ON public.launch_controls TO authenticated;
GRANT ALL ON public.launch_controls TO service_role;
ALTER TABLE public.launch_controls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read" ON public.launch_controls FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin update" ON public.launch_controls FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.launch_controls (id) VALUES (1);

CREATE TABLE public.compliance_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  title_fa text NOT NULL,
  title_en text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','approved','blocked')),
  required boolean NOT NULL DEFAULT true,
  notes text,
  evidence_url text,
  decided_by uuid,
  decided_at timestamptz,
  sort int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.compliance_items TO authenticated;
GRANT ALL ON public.compliance_items TO service_role;
ALTER TABLE public.compliance_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.compliance_items FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.compliance_items (key,title_fa,title_en,sort) VALUES
 ('network','انتخاب و بررسی شبکهٔ بلاک‌چین','Blockchain network selected and reviewed',1),
 ('offering_model','مدل عرضه (پیش‌فروش، عرضهٔ عمومی، ایردراپ)','Offering model (presale, public sale, airdrop)',2),
 ('sale_terms','شرایط فروش و قرارداد خریدار','Sale terms and purchaser agreement',3),
 ('geo_restrictions','محدودیت‌های جغرافیایی و تحریم','Geographic and sanctions restrictions',4),
 ('legal_review','بررسی و تأیید حقوقی','Legal review and sign-off',5);

CREATE OR REPLACE FUNCTION public.launch_ready() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT NOT EXISTS (SELECT 1 FROM public.compliance_items WHERE required AND status <> 'approved')
$$;

CREATE OR REPLACE FUNCTION public.guard_launch_controls() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF (NEW.presale_sales_enabled OR NEW.token_distribution_enabled OR NEW.airdrop_claims_enabled) AND NOT public.launch_ready() THEN
    RAISE EXCEPTION 'LAUNCH_BLOCKED: every required compliance item must be approved first';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER launch_controls_guard BEFORE UPDATE ON public.launch_controls FOR EACH ROW EXECUTE FUNCTION public.guard_launch_controls();

CREATE OR REPLACE FUNCTION public.compliance_item_stamp() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  NEW.updated_at := now();
  IF TG_OP='INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.decided_by := auth.uid();
    NEW.decided_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER compliance_items_stamp BEFORE INSERT OR UPDATE ON public.compliance_items FOR EACH ROW EXECUTE FUNCTION public.compliance_item_stamp();

CREATE OR REPLACE FUNCTION public.compliance_failsafe() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.launch_ready() THEN
    UPDATE public.launch_controls SET presale_sales_enabled=false, token_distribution_enabled=false, airdrop_claims_enabled=false
     WHERE id=1 AND (presale_sales_enabled OR token_distribution_enabled OR airdrop_claims_enabled);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER compliance_items_failsafe AFTER INSERT OR UPDATE OR DELETE ON public.compliance_items FOR EACH STATEMENT EXECUTE FUNCTION public.compliance_failsafe();

CREATE TABLE public.tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol text NOT NULL UNIQUE CHECK (symbol ~ '^[A-Z0-9]{2,12}$'),
  name text NOT NULL,
  network text NOT NULL DEFAULT 'bsc',
  standard text NOT NULL DEFAULT 'BEP-20',
  decimals int NOT NULL DEFAULT 18 CHECK (decimals BETWEEN 0 AND 36),
  max_supply numeric CHECK (max_supply IS NULL OR max_supply > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','announced','presale_ready','live','retired')),
  visible boolean NOT NULL DEFAULT false,
  description_fa text,
  description_en text,
  image_url text,
  contract_address text CHECK (contract_address IS NULL OR contract_address ~ '^0x[0-9a-fA-F]{40}$'),
  contract_public boolean NOT NULL DEFAULT false,
  sort int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id,symbol,name,network,standard,decimals,max_supply,status,visible,description_fa,description_en,image_url,contract_public,sort,created_at,updated_at) ON public.tokens TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tokens TO authenticated;
GRANT ALL ON public.tokens TO service_role;
ALTER TABLE public.tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read visible" ON public.tokens FOR SELECT TO anon, authenticated USING (visible OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin insert" ON public.tokens FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.tokens FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete" ON public.tokens FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.token_contracts() RETURNS TABLE(id uuid, contract_address text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT t.id, t.contract_address FROM public.tokens t
  WHERE t.contract_address IS NOT NULL
    AND (public.has_role(auth.uid(),'admin') OR (t.visible AND t.contract_public))
$$;
GRANT EXECUTE ON FUNCTION public.token_contracts() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.tokens_touch() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER tokens_touch BEFORE UPDATE ON public.tokens FOR EACH ROW EXECUTE FUNCTION public.tokens_touch();

INSERT INTO public.tokens (symbol,name,network,standard,decimals,max_supply,status,visible,contract_address,contract_public,sort)
SELECT 'NILE','NILE Token','bsc','BEP-20',18,10000000000,'announced',true,ls.contract_address,coalesce(ls.contract_public,false),1
FROM public.landing_settings ls WHERE ls.id=1
UNION ALL SELECT 'NILE','NILE Token','bsc','BEP-20',18,10000000000,'announced',true,NULL,false,1
WHERE NOT EXISTS (SELECT 1 FROM public.landing_settings WHERE id=1);

CREATE TABLE public.geo_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code text NOT NULL UNIQUE CHECK (country_code ~ '^[A-Z]{2}$'),
  continent text NOT NULL CHECK (continent IN ('africa','asia','europe','north_america','south_america','oceania')),
  status text NOT NULL DEFAULT 'blocked' CHECK (status IN ('allowed','waitlist','blocked')),
  note text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.geo_rules TO authenticated;
GRANT ALL ON public.geo_rules TO service_role;
ALTER TABLE public.geo_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.geo_rules FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER launch_controls_audit AFTER UPDATE ON public.launch_controls FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER compliance_items_audit AFTER INSERT OR UPDATE OR DELETE ON public.compliance_items FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER tokens_audit AFTER INSERT OR UPDATE OR DELETE ON public.tokens FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER geo_rules_audit AFTER INSERT OR UPDATE OR DELETE ON public.geo_rules FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();