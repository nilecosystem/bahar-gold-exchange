-- Newly registered tokens start without an assumed network or standard.
ALTER TABLE public.tokens ALTER COLUMN network SET DEFAULT '';
ALTER TABLE public.tokens ALTER COLUMN standard SET DEFAULT '';

-- ---------- settings ----------
CREATE TABLE public.presale_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  require_distinct_approver boolean NOT NULL DEFAULT true,
  order_expiry_hours int NOT NULL DEFAULT 48 CHECK (order_expiry_hours BETWEEN 1 AND 720),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.presale_settings TO authenticated;
GRANT ALL ON public.presale_settings TO service_role;
ALTER TABLE public.presale_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read" ON public.presale_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.presale_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.presale_settings (id) VALUES (1);

-- ---------- vesting ----------
CREATE TABLE public.vesting_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id uuid REFERENCES public.tokens(id) ON DELETE CASCADE,
  name_fa text NOT NULL DEFAULT '',
  name_en text NOT NULL CHECK (btrim(name_en) <> ''),
  tge_percent numeric NOT NULL DEFAULT 100 CHECK (tge_percent >= 0 AND tge_percent <= 100),
  cliff_days int NOT NULL DEFAULT 0 CHECK (cliff_days BETWEEN 0 AND 3650),
  vesting_days int NOT NULL DEFAULT 0 CHECK (vesting_days BETWEEN 0 AND 3650),
  interval_days int NOT NULL DEFAULT 30 CHECK (interval_days BETWEEN 1 AND 3650),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (tge_percent = 100 OR vesting_days > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vesting_schedules TO authenticated;
GRANT ALL ON public.vesting_schedules TO service_role;
ALTER TABLE public.vesting_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.vesting_schedules FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ---------- campaigns ----------
CREATE TABLE public.presale_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_id uuid NOT NULL REFERENCES public.tokens(id) ON DELETE RESTRICT,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 60),
  title_fa text NOT NULL DEFAULT '',
  title_en text NOT NULL CHECK (btrim(title_en) <> ''),
  summary_fa text, summary_en text,
  description_fa text, description_en text,
  image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  terms_fa text, terms_en text,
  disclosure_fa text, disclosure_en text,
  eligibility_fa text, eligibility_en text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','pending_approval','active','paused','sold_out','completed','cancelled','archived')),
  visible boolean NOT NULL DEFAULT false,
  sandbox boolean NOT NULL DEFAULT false,
  starts_at timestamptz,
  ends_at timestamptz,
  price_currency text NOT NULL DEFAULT 'USDT' CHECK (price_currency ~ '^[A-Z0-9]{2,10}$'),
  total_allocation numeric CHECK (total_allocation IS NULL OR total_allocation > 0),
  per_user_max numeric CHECK (per_user_max IS NULL OR per_user_max > 0),
  kyc_required boolean NOT NULL DEFAULT true,
  min_kyc_level int NOT NULL DEFAULT 1 CHECK (min_kyc_level BETWEEN 0 AND 10),
  admin_notes text,
  sort int NOT NULL DEFAULT 0,
  created_by uuid DEFAULT auth.uid(),
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (token_id, slug),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
  CHECK (NOT (sandbox AND visible))
);
COMMENT ON COLUMN public.presale_campaigns.sandbox IS 'Test campaign: never public, admin-only orders, excluded from token supply checks, never distributable.';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.presale_campaigns TO authenticated;
GRANT ALL ON public.presale_campaigns TO service_role;
ALTER TABLE public.presale_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read" ON public.presale_campaigns FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin insert" ON public.presale_campaigns FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.presale_campaigns FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete draft" ON public.presale_campaigns FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin') AND status = 'draft');

CREATE TABLE public.presale_campaign_countries (
  campaign_id uuid NOT NULL REFERENCES public.presale_campaigns(id) ON DELETE CASCADE,
  country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campaign_id, country_code)
);
GRANT SELECT, INSERT, DELETE ON public.presale_campaign_countries TO authenticated;
GRANT ALL ON public.presale_campaign_countries TO service_role;
ALTER TABLE public.presale_campaign_countries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.presale_campaign_countries FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.presale_campaign_faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.presale_campaigns(id) ON DELETE CASCADE,
  question_fa text NOT NULL DEFAULT '',
  question_en text NOT NULL CHECK (btrim(question_en) <> ''),
  answer_fa text, answer_en text,
  visible boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.presale_campaign_faqs TO authenticated;
GRANT ALL ON public.presale_campaign_faqs TO service_role;
ALTER TABLE public.presale_campaign_faqs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.presale_campaign_faqs FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ---------- phases ----------
CREATE TABLE public.presale_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.presale_campaigns(id) ON DELETE CASCADE,
  phase_no int NOT NULL CHECK (phase_no >= 1),
  name_fa text NOT NULL DEFAULT '',
  name_en text NOT NULL CHECK (btrim(name_en) <> ''),
  description_fa text, description_en text,
  price_per_token numeric CHECK (price_per_token IS NULL OR price_per_token > 0),
  allocation numeric CHECK (allocation IS NULL OR allocation > 0),
  min_purchase numeric CHECK (min_purchase IS NULL OR min_purchase > 0),
  max_purchase numeric CHECK (max_purchase IS NULL OR max_purchase > 0),
  per_user_max numeric CHECK (per_user_max IS NULL OR per_user_max > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  min_kyc_level int CHECK (min_kyc_level IS NULL OR min_kyc_level BETWEEN 0 AND 10),
  eligibility_fa text, eligibility_en text,
  vesting_schedule_id uuid REFERENCES public.vesting_schedules(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','pending_approval','active','paused','sold_out','completed','cancelled','archived')),
  visible boolean NOT NULL DEFAULT true,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT presale_phases_no_unique UNIQUE (campaign_id, phase_no) DEFERRABLE INITIALLY DEFERRED,
  CHECK (max_purchase IS NULL OR min_purchase IS NULL OR max_purchase >= min_purchase),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.presale_phases TO authenticated;
GRANT ALL ON public.presale_phases TO service_role;
ALTER TABLE public.presale_phases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read" ON public.presale_phases FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin insert" ON public.presale_phases FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.presale_phases FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete draft" ON public.presale_phases FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin') AND status IN ('draft','cancelled'));

CREATE TABLE public.presale_phase_payment_methods (
  phase_id uuid NOT NULL REFERENCES public.presale_phases(id) ON DELETE CASCADE,
  method_id text NOT NULL REFERENCES public.payment_methods(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (phase_id, method_id)
);
GRANT SELECT, INSERT, DELETE ON public.presale_phase_payment_methods TO authenticated;
GRANT ALL ON public.presale_phase_payment_methods TO service_role;
ALTER TABLE public.presale_phase_payment_methods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.presale_phase_payment_methods FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ---------- approvals ----------
CREATE TABLE public.presale_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('campaign','phase')),
  campaign_id uuid NOT NULL REFERENCES public.presale_campaigns(id) ON DELETE CASCADE,
  phase_id uuid REFERENCES public.presale_phases(id) ON DELETE CASCADE,
  requested_by uuid,
  requested_at timestamptz NOT NULL DEFAULT now(),
  request_note text,
  decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending','approved','rejected','withdrawn')),
  decided_by uuid,
  decided_at timestamptz,
  decision_note text,
  CHECK ((target_type = 'phase') = (phase_id IS NOT NULL))
);
CREATE UNIQUE INDEX presale_approvals_one_pending ON public.presale_approvals (campaign_id, coalesce(phase_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE decision = 'pending';
GRANT SELECT ON public.presale_approvals TO authenticated;
GRANT ALL ON public.presale_approvals TO service_role;
ALTER TABLE public.presale_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read" ON public.presale_approvals FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- ---------- orders ----------
CREATE TABLE public.presale_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  user_id uuid NOT NULL,
  token_id uuid NOT NULL REFERENCES public.tokens(id) ON DELETE RESTRICT,
  campaign_id uuid NOT NULL REFERENCES public.presale_campaigns(id) ON DELETE RESTRICT,
  phase_id uuid NOT NULL REFERENCES public.presale_phases(id) ON DELETE RESTRICT,
  token_qty numeric NOT NULL CHECK (token_qty > 0),
  unit_price numeric NOT NULL CHECK (unit_price > 0),
  price_currency text NOT NULL,
  total_amount numeric NOT NULL CHECK (total_amount > 0),
  payment_method_id text NOT NULL REFERENCES public.payment_methods(id) ON DELETE RESTRICT,
  country_code text NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  status text NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment','payment_submitted','payment_verified','allocated','rejected','cancelled','expired')),
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','under_review','verified','rejected')),
  customer_reference text,
  customer_reference_at timestamptz,
  idempotency_key text NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 80),
  sandbox boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL,
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);
COMMENT ON COLUMN public.presale_orders.customer_reference IS 'Customer-supplied payment reference. Never proof of payment; verification lives in presale_payment_verifications.';
CREATE INDEX presale_orders_phase_status ON public.presale_orders (phase_id, status);
CREATE INDEX presale_orders_user ON public.presale_orders (user_id, created_at DESC);
GRANT SELECT ON public.presale_orders TO authenticated;
GRANT ALL ON public.presale_orders TO service_role;
ALTER TABLE public.presale_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.presale_orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.presale_payment_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.presale_orders(id) ON DELETE RESTRICT,
  source text NOT NULL CHECK (source IN ('block_explorer','bank_statement','provider_dashboard','provider_webhook','other')),
  external_reference text NOT NULL CHECK (length(btrim(external_reference)) BETWEEN 4 AND 200),
  amount_received numeric NOT NULL CHECK (amount_received >= 0),
  asset text NOT NULL,
  network text,
  result text NOT NULL CHECK (result IN ('confirmed','overpaid','underpaid','rejected')),
  evidence_url text CHECK (evidence_url IS NULL OR evidence_url ~ '^https://'),
  notes text,
  verified_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX presale_verif_reference_once ON public.presale_payment_verifications (lower(btrim(external_reference))) WHERE result IN ('confirmed','overpaid');
CREATE UNIQUE INDEX presale_verif_order_once ON public.presale_payment_verifications (order_id) WHERE result IN ('confirmed','overpaid');
GRANT SELECT ON public.presale_payment_verifications TO authenticated;
GRANT ALL ON public.presale_payment_verifications TO service_role;
ALTER TABLE public.presale_payment_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read" ON public.presale_payment_verifications FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- ---------- allocations & distribution ----------
CREATE TABLE public.presale_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.presale_orders(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL,
  token_id uuid NOT NULL REFERENCES public.tokens(id) ON DELETE RESTRICT,
  campaign_id uuid NOT NULL REFERENCES public.presale_campaigns(id) ON DELETE RESTRICT,
  phase_id uuid NOT NULL REFERENCES public.presale_phases(id) ON DELETE RESTRICT,
  token_qty numeric NOT NULL CHECK (token_qty > 0),
  vesting_schedule_id uuid REFERENCES public.vesting_schedules(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval','approved','on_hold','scheduled','partially_distributed','distributed','cancelled')),
  sandbox boolean NOT NULL DEFAULT false,
  created_by uuid,
  approved_by uuid,
  approved_at timestamptz,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.presale_allocations IS 'Internal allocation ledger. Not an on-chain balance.';
GRANT SELECT ON public.presale_allocations TO authenticated;
GRANT ALL ON public.presale_allocations TO service_role;
ALTER TABLE public.presale_allocations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.presale_allocations FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.presale_distribution_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  allocation_id uuid NOT NULL REFERENCES public.presale_allocations(id) ON DELETE CASCADE,
  seq int NOT NULL CHECK (seq >= 1),
  offset_days int NOT NULL CHECK (offset_days >= 0),
  due_at timestamptz,
  token_qty numeric NOT NULL CHECK (token_qty > 0),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','approved','on_hold','distributed','cancelled')),
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (allocation_id, seq)
);
COMMENT ON COLUMN public.presale_distribution_schedules.offset_days IS 'Days after the token generation event (TGE). due_at stays empty until a real TGE date exists.';
GRANT SELECT ON public.presale_distribution_schedules TO authenticated;
GRANT ALL ON public.presale_distribution_schedules TO service_role;
ALTER TABLE public.presale_distribution_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.presale_distribution_schedules FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.presale_allocations a WHERE a.id = allocation_id AND a.user_id = auth.uid()));

CREATE TABLE public.presale_distribution_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid NOT NULL UNIQUE REFERENCES public.presale_distribution_schedules(id) ON DELETE RESTRICT,
  token_qty numeric NOT NULL CHECK (token_qty > 0),
  network text NOT NULL,
  tx_hash text NOT NULL UNIQUE CHECK (length(btrim(tx_hash)) BETWEEN 10 AND 200),
  onchain_verified boolean NOT NULL DEFAULT false,
  recorded_by uuid NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.presale_distribution_records IS 'Records a transfer executed manually outside the platform. The platform never signs or sends tokens.';
GRANT SELECT ON public.presale_distribution_records TO authenticated;
GRANT ALL ON public.presale_distribution_records TO service_role;
ALTER TABLE public.presale_distribution_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.presale_distribution_records FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.presale_distribution_schedules s JOIN public.presale_allocations a ON a.id = s.allocation_id WHERE s.id = schedule_id AND a.user_id = auth.uid()));

-- ---------- helpers ----------
CREATE OR REPLACE FUNCTION public.presale_internal() RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$
  SELECT coalesce(current_setting('nile.presale_tx', true), '') = 'on'
$$;

CREATE OR REPLACE FUNCTION public.presale_transition_ok(_from text, _to text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  SELECT CASE _from
    WHEN 'draft' THEN _to IN ('pending_approval','cancelled','archived')
    WHEN 'pending_approval' THEN _to IN ('draft','scheduled','cancelled')
    WHEN 'scheduled' THEN _to IN ('active','paused','draft','cancelled')
    WHEN 'active' THEN _to IN ('paused','sold_out','completed','cancelled')
    WHEN 'paused' THEN _to IN ('active','draft','completed','cancelled')
    WHEN 'sold_out' THEN _to IN ('completed')
    WHEN 'completed' THEN _to IN ('archived')
    WHEN 'cancelled' THEN _to IN ('archived')
    ELSE false END
$$;

/* Tokens reserved or sold in a phase (expired reservations excluded). */
CREATE OR REPLACE FUNCTION public.presale_phase_used(_phase uuid, _exclude_order uuid DEFAULT NULL) RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT coalesce(sum(token_qty), 0) FROM public.presale_orders
  WHERE phase_id = _phase AND (_exclude_order IS NULL OR id <> _exclude_order)
    AND (status IN ('payment_submitted','payment_verified','allocated') OR (status = 'pending_payment' AND expires_at > now()))
$$;
REVOKE ALL ON FUNCTION public.presale_phase_used(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_phase_used(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.presale_phase_sold(_phase uuid) RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT coalesce(sum(token_qty), 0) FROM public.presale_orders WHERE phase_id = _phase AND status IN ('payment_verified','allocated')
$$;
REVOKE ALL ON FUNCTION public.presale_phase_sold(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_phase_sold(uuid) TO service_role;

-- ---------- guards ----------
CREATE OR REPLACE FUNCTION public.guard_presale_campaign() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE phase_sum numeric;
BEGIN
  NEW.updated_at := now();
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'draft'; NEW.approved_by := NULL; NEW.approved_at := NULL; NEW.created_by := auth.uid();
    IF NEW.sandbox THEN NEW.visible := false; END IF;
    RETURN NEW;
  END IF;
  NEW.sandbox := OLD.sandbox; NEW.created_by := OLD.created_by;
  IF NOT public.presale_internal() THEN
    IF NEW.status IS DISTINCT FROM OLD.status OR NEW.approved_by IS DISTINCT FROM OLD.approved_by OR NEW.approved_at IS DISTINCT FROM OLD.approved_at THEN
      RAISE EXCEPTION 'PRESALE_STATUS_VIA_RPC';
    END IF;
    IF OLD.status <> 'draft' AND (
      NEW.token_id IS DISTINCT FROM OLD.token_id OR NEW.price_currency IS DISTINCT FROM OLD.price_currency OR
      NEW.total_allocation IS DISTINCT FROM OLD.total_allocation OR NEW.per_user_max IS DISTINCT FROM OLD.per_user_max OR
      NEW.kyc_required IS DISTINCT FROM OLD.kyc_required OR NEW.min_kyc_level IS DISTINCT FROM OLD.min_kyc_level OR
      NEW.terms_fa IS DISTINCT FROM OLD.terms_fa OR NEW.terms_en IS DISTINCT FROM OLD.terms_en OR
      NEW.disclosure_fa IS DISTINCT FROM OLD.disclosure_fa OR NEW.disclosure_en IS DISTINCT FROM OLD.disclosure_en OR
      NEW.eligibility_fa IS DISTINCT FROM OLD.eligibility_fa OR NEW.eligibility_en IS DISTINCT FROM OLD.eligibility_en) THEN
      RAISE EXCEPTION 'PRESALE_CAMPAIGN_LOCKED';
    END IF;
    IF OLD.status NOT IN ('draft','scheduled','paused') AND (NEW.starts_at IS DISTINCT FROM OLD.starts_at OR NEW.ends_at IS DISTINCT FROM OLD.ends_at) THEN
      RAISE EXCEPTION 'PRESALE_CAMPAIGN_LOCKED';
    END IF;
  END IF;
  IF NEW.total_allocation IS NOT NULL THEN
    SELECT coalesce(sum(CASE WHEN p.status = 'cancelled' THEN public.presale_phase_sold(p.id) ELSE coalesce(p.allocation, 0) END), 0)
      INTO phase_sum FROM public.presale_phases p WHERE p.campaign_id = NEW.id;
    IF phase_sum > NEW.total_allocation THEN RAISE EXCEPTION 'PRESALE_CAMPAIGN_CAP_BELOW_PHASES'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER presale_campaigns_guard BEFORE INSERT OR UPDATE ON public.presale_campaigns FOR EACH ROW EXECUTE FUNCTION public.guard_presale_campaign();

CREATE OR REPLACE FUNCTION public.guard_presale_phase() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.presale_campaigns; tk public.tokens; camp_sum numeric; token_sum numeric; used numeric;
BEGIN
  NEW.updated_at := now();
  SELECT * INTO c FROM public.presale_campaigns WHERE id = NEW.campaign_id;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'draft';
    IF c.status IN ('completed','cancelled','archived','sold_out') THEN RAISE EXCEPTION 'PRESALE_CAMPAIGN_CLOSED'; END IF;
  ELSE
    IF NEW.campaign_id IS DISTINCT FROM OLD.campaign_id THEN RAISE EXCEPTION 'PRESALE_PHASE_LOCKED'; END IF;
    IF NOT public.presale_internal() THEN
      IF NEW.status IS DISTINCT FROM OLD.status THEN RAISE EXCEPTION 'PRESALE_STATUS_VIA_RPC'; END IF;
      IF OLD.status <> 'draft' AND (
        NEW.price_per_token IS DISTINCT FROM OLD.price_per_token OR NEW.allocation IS DISTINCT FROM OLD.allocation OR
        NEW.min_purchase IS DISTINCT FROM OLD.min_purchase OR NEW.max_purchase IS DISTINCT FROM OLD.max_purchase OR
        NEW.per_user_max IS DISTINCT FROM OLD.per_user_max OR NEW.min_kyc_level IS DISTINCT FROM OLD.min_kyc_level OR
        NEW.vesting_schedule_id IS DISTINCT FROM OLD.vesting_schedule_id OR
        NEW.eligibility_fa IS DISTINCT FROM OLD.eligibility_fa OR NEW.eligibility_en IS DISTINCT FROM OLD.eligibility_en) THEN
        RAISE EXCEPTION 'PRESALE_PHASE_LOCKED';
      END IF;
      IF OLD.status NOT IN ('draft','scheduled','paused') AND (NEW.starts_at IS DISTINCT FROM OLD.starts_at OR NEW.ends_at IS DISTINCT FROM OLD.ends_at) THEN
        RAISE EXCEPTION 'PRESALE_PHASE_LOCKED';
      END IF;
    END IF;
  END IF;
  IF NEW.allocation IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.allocation IS DISTINCT FROM OLD.allocation) THEN
    IF TG_OP = 'UPDATE' THEN
      used := public.presale_phase_used(NEW.id);
      IF NEW.allocation < used THEN RAISE EXCEPTION 'PRESALE_ALLOCATION_BELOW_USED'; END IF;
    END IF;
    SELECT coalesce(sum(CASE WHEN p.status = 'cancelled' THEN public.presale_phase_sold(p.id) ELSE coalesce(p.allocation, 0) END), 0)
      INTO camp_sum FROM public.presale_phases p WHERE p.campaign_id = NEW.campaign_id AND p.id <> NEW.id;
    IF c.total_allocation IS NOT NULL AND camp_sum + NEW.allocation > c.total_allocation THEN
      RAISE EXCEPTION 'PRESALE_CAMPAIGN_CAP_EXCEEDED';
    END IF;
    IF NOT c.sandbox THEN
      SELECT * INTO tk FROM public.tokens WHERE id = c.token_id;
      IF tk.max_supply IS NOT NULL THEN
        SELECT coalesce(sum(CASE WHEN p.status = 'cancelled' THEN public.presale_phase_sold(p.id) ELSE coalesce(p.allocation, 0) END), 0)
          INTO token_sum FROM public.presale_phases p JOIN public.presale_campaigns pc ON pc.id = p.campaign_id
          WHERE pc.token_id = c.token_id AND NOT pc.sandbox AND p.id <> NEW.id;
        IF token_sum + NEW.allocation > tk.max_supply THEN RAISE EXCEPTION 'PRESALE_TOKEN_SUPPLY_EXCEEDED'; END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER presale_phases_guard BEFORE INSERT OR UPDATE ON public.presale_phases FOR EACH ROW EXECUTE FUNCTION public.guard_presale_phase();

CREATE OR REPLACE FUNCTION public.guard_presale_campaign_child() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE st text;
BEGIN
  SELECT status INTO st FROM public.presale_campaigns WHERE id = coalesce(NEW.campaign_id, OLD.campaign_id);
  IF st IS NOT NULL AND st <> 'draft' AND NOT public.presale_internal() THEN RAISE EXCEPTION 'PRESALE_CAMPAIGN_LOCKED'; END IF;
  RETURN coalesce(NEW, OLD);
END $$;
CREATE TRIGGER presale_countries_guard BEFORE INSERT OR UPDATE OR DELETE ON public.presale_campaign_countries FOR EACH ROW EXECUTE FUNCTION public.guard_presale_campaign_child();

CREATE OR REPLACE FUNCTION public.guard_presale_phase_methods() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE st text;
BEGIN
  SELECT status INTO st FROM public.presale_phases WHERE id = coalesce(NEW.phase_id, OLD.phase_id);
  IF st IS NOT NULL AND st NOT IN ('draft','paused') AND NOT public.presale_internal() THEN RAISE EXCEPTION 'PRESALE_PHASE_LOCKED'; END IF;
  RETURN coalesce(NEW, OLD);
END $$;
CREATE TRIGGER presale_phase_methods_guard BEFORE INSERT OR UPDATE OR DELETE ON public.presale_phase_payment_methods FOR EACH ROW EXECUTE FUNCTION public.guard_presale_phase_methods();

CREATE OR REPLACE FUNCTION public.guard_vesting_schedule() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP <> 'INSERT' AND (EXISTS (SELECT 1 FROM public.presale_allocations WHERE vesting_schedule_id = OLD.id)
     OR EXISTS (SELECT 1 FROM public.presale_phases WHERE vesting_schedule_id = OLD.id AND status <> 'draft')) THEN
    IF TG_OP = 'DELETE' OR NEW.tge_percent IS DISTINCT FROM OLD.tge_percent OR NEW.cliff_days IS DISTINCT FROM OLD.cliff_days
       OR NEW.vesting_days IS DISTINCT FROM OLD.vesting_days OR NEW.interval_days IS DISTINCT FROM OLD.interval_days OR NEW.token_id IS DISTINCT FROM OLD.token_id THEN
      RAISE EXCEPTION 'PRESALE_VESTING_IN_USE';
    END IF;
  END IF;
  IF TG_OP <> 'DELETE' THEN NEW.updated_at := now(); END IF;
  RETURN coalesce(NEW, OLD);
END $$;
CREATE TRIGGER vesting_schedules_guard BEFORE INSERT OR UPDATE OR DELETE ON public.vesting_schedules FOR EACH ROW EXECUTE FUNCTION public.guard_vesting_schedule();

CREATE OR REPLACE FUNCTION public.presale_settings_touch() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER presale_settings_touch BEFORE UPDATE ON public.presale_settings FOR EACH ROW EXECUTE FUNCTION public.presale_settings_touch();

-- ---------- status workflow ----------
CREATE OR REPLACE FUNCTION public.presale_set_status(_target text, _id uuid, _status text, _note text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.presale_campaigns; p public.presale_phases; cur text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  IF _target = 'campaign' THEN
    SELECT * INTO c FROM public.presale_campaigns WHERE id = _id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
    cur := c.status;
  ELSIF _target = 'phase' THEN
    SELECT * INTO p FROM public.presale_phases WHERE id = _id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
    SELECT * INTO c FROM public.presale_campaigns WHERE id = p.campaign_id FOR UPDATE;
    cur := p.status;
  ELSE RAISE EXCEPTION 'PRESALE_BAD_TARGET'; END IF;

  IF NOT public.presale_transition_ok(cur, _status) THEN RAISE EXCEPTION 'PRESALE_BAD_TRANSITION'; END IF;
  IF cur = 'pending_approval' AND _status = 'scheduled' THEN RAISE EXCEPTION 'PRESALE_NEEDS_APPROVAL'; END IF;

  IF _status = 'pending_approval' THEN
    IF _target = 'campaign' THEN
      IF c.starts_at IS NULL THEN RAISE EXCEPTION 'PRESALE_NEEDS_START'; END IF;
      IF NOT c.sandbox AND NOT EXISTS (SELECT 1 FROM public.presale_campaign_countries WHERE campaign_id = c.id) THEN RAISE EXCEPTION 'PRESALE_NEEDS_COUNTRIES'; END IF;
      IF NOT EXISTS (SELECT 1 FROM public.presale_phases WHERE campaign_id = c.id AND status <> 'cancelled' AND price_per_token IS NOT NULL AND allocation IS NOT NULL) THEN RAISE EXCEPTION 'PRESALE_NEEDS_PHASE'; END IF;
    ELSE
      IF p.price_per_token IS NULL OR p.allocation IS NULL OR p.starts_at IS NULL THEN RAISE EXCEPTION 'PRESALE_PHASE_INCOMPLETE'; END IF;
    END IF;
    INSERT INTO public.presale_approvals (target_type, campaign_id, phase_id, requested_by, request_note)
    VALUES (_target, c.id, CASE WHEN _target = 'phase' THEN p.id END, auth.uid(), nullif(btrim(coalesce(_note, '')), ''));
  END IF;
  IF cur = 'pending_approval' AND _status IN ('draft','cancelled') THEN
    UPDATE public.presale_approvals SET decision = 'withdrawn', decided_by = auth.uid(), decided_at = now(), decision_note = nullif(btrim(coalesce(_note, '')), '')
    WHERE campaign_id = c.id AND decision = 'pending' AND phase_id IS NOT DISTINCT FROM (CASE WHEN _target = 'phase' THEN p.id END);
  END IF;
  IF _status = 'draft' AND cur IN ('scheduled','paused') THEN
    IF _target = 'campaign' AND EXISTS (SELECT 1 FROM public.presale_orders WHERE campaign_id = c.id) THEN RAISE EXCEPTION 'PRESALE_HAS_ORDERS'; END IF;
    IF _target = 'phase' AND EXISTS (SELECT 1 FROM public.presale_orders WHERE phase_id = p.id) THEN RAISE EXCEPTION 'PRESALE_HAS_ORDERS'; END IF;
  END IF;
  IF _target = 'phase' AND _status IN ('active') AND c.status NOT IN ('scheduled','active','paused') THEN RAISE EXCEPTION 'PRESALE_CAMPAIGN_NOT_APPROVED'; END IF;

  PERFORM set_config('nile.presale_tx', 'on', true);
  IF _target = 'campaign' THEN
    UPDATE public.presale_campaigns SET status = _status,
      approved_by = CASE WHEN _status = 'draft' THEN NULL ELSE approved_by END,
      approved_at = CASE WHEN _status = 'draft' THEN NULL ELSE approved_at END,
      visible = CASE WHEN _status IN ('draft','pending_approval','cancelled','archived') THEN false ELSE visible END
    WHERE id = c.id;
    IF _status IN ('completed','cancelled') THEN
      UPDATE public.presale_phases SET status = _status WHERE campaign_id = c.id AND status IN ('draft','pending_approval','scheduled','active','paused','sold_out')
        AND NOT (_status = 'completed' AND status IN ('draft','pending_approval'));
      UPDATE public.presale_phases SET status = 'cancelled' WHERE campaign_id = c.id AND status IN ('draft','pending_approval') AND _status = 'completed';
      UPDATE public.presale_approvals SET decision = 'withdrawn', decided_by = auth.uid(), decided_at = now() WHERE campaign_id = c.id AND decision = 'pending';
    END IF;
    IF _status = 'cancelled' THEN
      UPDATE public.presale_orders SET status = 'cancelled', updated_at = now(), admin_note = coalesce(admin_note, 'Campaign cancelled') WHERE campaign_id = c.id AND status = 'pending_payment';
    END IF;
    IF _status = 'archived' THEN
      UPDATE public.presale_phases SET status = 'archived' WHERE campaign_id = c.id AND status <> 'archived';
      UPDATE public.presale_approvals SET decision = 'withdrawn', decided_by = auth.uid(), decided_at = now() WHERE campaign_id = c.id AND decision = 'pending';
    END IF;
  ELSE
    UPDATE public.presale_phases SET status = _status WHERE id = p.id;
    IF _status = 'cancelled' THEN
      UPDATE public.presale_orders SET status = 'cancelled', updated_at = now(), admin_note = coalesce(admin_note, 'Phase cancelled') WHERE phase_id = p.id AND status = 'pending_payment';
    END IF;
  END IF;
  PERFORM set_config('nile.presale_tx', 'off', true);
END $$;
REVOKE ALL ON FUNCTION public.presale_set_status(text, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_set_status(text, uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_decide_approval(_id uuid, _approve boolean, _note text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.presale_approvals; distinct_req boolean;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO a FROM public.presale_approvals WHERE id = _id FOR UPDATE;
  IF NOT FOUND OR a.decision <> 'pending' THEN RAISE EXCEPTION 'PRESALE_APPROVAL_CLOSED'; END IF;
  SELECT require_distinct_approver INTO distinct_req FROM public.presale_settings WHERE id = 1;
  IF coalesce(distinct_req, true) AND a.requested_by = auth.uid() THEN RAISE EXCEPTION 'PRESALE_SAME_APPROVER'; END IF;
  IF NOT _approve AND coalesce(btrim(_note), '') = '' THEN RAISE EXCEPTION 'PRESALE_NOTE_REQUIRED'; END IF;
  UPDATE public.presale_approvals SET decision = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
    decided_by = auth.uid(), decided_at = now(), decision_note = nullif(btrim(coalesce(_note, '')), '') WHERE id = _id;
  PERFORM set_config('nile.presale_tx', 'on', true);
  IF a.target_type = 'campaign' THEN
    UPDATE public.presale_campaigns SET status = CASE WHEN _approve THEN 'scheduled' ELSE 'draft' END,
      approved_by = CASE WHEN _approve THEN auth.uid() END, approved_at = CASE WHEN _approve THEN now() END
    WHERE id = a.campaign_id AND status = 'pending_approval';
  ELSE
    UPDATE public.presale_phases SET status = CASE WHEN _approve THEN 'scheduled' ELSE 'draft' END WHERE id = a.phase_id AND status = 'pending_approval';
  END IF;
  PERFORM set_config('nile.presale_tx', 'off', true);
END $$;
REVOKE ALL ON FUNCTION public.presale_decide_approval(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_decide_approval(uuid, boolean, text) TO authenticated;

-- ---------- duplicate / reorder ----------
CREATE OR REPLACE FUNCTION public.presale_duplicate_campaign(_id uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.presale_campaigns; nid uuid; nslug text; n int := 1; ph record; npid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO c FROM public.presale_campaigns WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  LOOP
    nslug := left(c.slug, 50) || '-copy' || CASE WHEN n > 1 THEN '-' || n ELSE '' END;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.presale_campaigns WHERE token_id = c.token_id AND slug = nslug);
    n := n + 1;
  END LOOP;
  INSERT INTO public.presale_campaigns (token_id, slug, title_fa, title_en, summary_fa, summary_en, description_fa, description_en, image_url,
    terms_fa, terms_en, disclosure_fa, disclosure_en, eligibility_fa, eligibility_en, sandbox, starts_at, ends_at, price_currency,
    total_allocation, per_user_max, kyc_required, min_kyc_level, admin_notes, sort)
  VALUES (c.token_id, nslug, c.title_fa, c.title_en || ' (copy)', c.summary_fa, c.summary_en, c.description_fa, c.description_en, c.image_url,
    c.terms_fa, c.terms_en, c.disclosure_fa, c.disclosure_en, c.eligibility_fa, c.eligibility_en, c.sandbox, c.starts_at, c.ends_at, c.price_currency,
    c.total_allocation, c.per_user_max, c.kyc_required, c.min_kyc_level, c.admin_notes, c.sort + 1)
  RETURNING id INTO nid;
  INSERT INTO public.presale_campaign_countries (campaign_id, country_code) SELECT nid, country_code FROM public.presale_campaign_countries WHERE campaign_id = _id;
  INSERT INTO public.presale_campaign_faqs (campaign_id, question_fa, question_en, answer_fa, answer_en, visible, sort)
    SELECT nid, question_fa, question_en, answer_fa, answer_en, visible, sort FROM public.presale_campaign_faqs WHERE campaign_id = _id;
  FOR ph IN SELECT * FROM public.presale_phases WHERE campaign_id = _id AND status <> 'cancelled' ORDER BY phase_no LOOP
    INSERT INTO public.presale_phases (campaign_id, phase_no, name_fa, name_en, description_fa, description_en, price_per_token, allocation,
      min_purchase, max_purchase, per_user_max, starts_at, ends_at, min_kyc_level, eligibility_fa, eligibility_en, vesting_schedule_id, visible, admin_notes)
    VALUES (nid, ph.phase_no, ph.name_fa, ph.name_en, ph.description_fa, ph.description_en, ph.price_per_token, ph.allocation,
      ph.min_purchase, ph.max_purchase, ph.per_user_max, ph.starts_at, ph.ends_at, ph.min_kyc_level, ph.eligibility_fa, ph.eligibility_en, ph.vesting_schedule_id, ph.visible, ph.admin_notes)
    RETURNING id INTO npid;
    INSERT INTO public.presale_phase_payment_methods (phase_id, method_id) SELECT npid, method_id FROM public.presale_phase_payment_methods WHERE phase_id = ph.id;
  END LOOP;
  RETURN nid;
END $$;
REVOKE ALL ON FUNCTION public.presale_duplicate_campaign(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_duplicate_campaign(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_duplicate_phase(_id uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ph public.presale_phases; npid uuid; nno int;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO ph FROM public.presale_phases WHERE id = _id;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  PERFORM 1 FROM public.presale_campaigns WHERE id = ph.campaign_id FOR UPDATE;
  SELECT coalesce(max(phase_no), 0) + 1 INTO nno FROM public.presale_phases WHERE campaign_id = ph.campaign_id;
  INSERT INTO public.presale_phases (campaign_id, phase_no, name_fa, name_en, description_fa, description_en, price_per_token, allocation,
    min_purchase, max_purchase, per_user_max, starts_at, ends_at, min_kyc_level, eligibility_fa, eligibility_en, vesting_schedule_id, visible, admin_notes)
  VALUES (ph.campaign_id, nno, ph.name_fa, ph.name_en || ' (copy)', ph.description_fa, ph.description_en, ph.price_per_token, ph.allocation,
    ph.min_purchase, ph.max_purchase, ph.per_user_max, ph.starts_at, ph.ends_at, ph.min_kyc_level, ph.eligibility_fa, ph.eligibility_en, ph.vesting_schedule_id, ph.visible, ph.admin_notes)
  RETURNING id INTO npid;
  INSERT INTO public.presale_phase_payment_methods (phase_id, method_id) SELECT npid, method_id FROM public.presale_phase_payment_methods WHERE phase_id = _id;
  RETURN npid;
END $$;
REVOKE ALL ON FUNCTION public.presale_duplicate_phase(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_duplicate_phase(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_move_phase(_id uuid, _dir int) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ph public.presale_phases; other public.presale_phases;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO ph FROM public.presale_phases WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  IF _dir < 0 THEN
    SELECT * INTO other FROM public.presale_phases WHERE campaign_id = ph.campaign_id AND phase_no < ph.phase_no ORDER BY phase_no DESC LIMIT 1 FOR UPDATE;
  ELSE
    SELECT * INTO other FROM public.presale_phases WHERE campaign_id = ph.campaign_id AND phase_no > ph.phase_no ORDER BY phase_no LIMIT 1 FOR UPDATE;
  END IF;
  IF other.id IS NULL THEN RETURN; END IF;
  UPDATE public.presale_phases SET phase_no = other.phase_no WHERE id = ph.id;
  UPDATE public.presale_phases SET phase_no = ph.phase_no WHERE id = other.id;
END $$;
REVOKE ALL ON FUNCTION public.presale_move_phase(uuid, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_move_phase(uuid, int) TO authenticated;

-- ---------- orders ----------
CREATE OR REPLACE FUNCTION public.presale_is_live(_status text, _starts timestamptz, _ends timestamptz) RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$
  SELECT (_status = 'active' OR (_status = 'scheduled' AND _starts IS NOT NULL AND _starts <= now()))
     AND (_starts IS NULL OR _starts <= now()) AND (_ends IS NULL OR _ends > now())
$$;

CREATE OR REPLACE FUNCTION public.place_presale_order(_phase uuid, _qty numeric, _method text, _country text, _idempotency text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid := auth.uid(); existing uuid; ph public.presale_phases; c public.presale_campaigns; tk public.tokens; m public.payment_methods;
  prof public.profiles; need_level int; used numeric; user_phase numeric; user_camp numeric; camp_used numeric; exp_hours int; nid uuid; cc text := upper(btrim(coalesce(_country, '')));
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'PRESALE_AUTH'; END IF;
  IF _idempotency IS NULL OR length(_idempotency) NOT BETWEEN 8 AND 80 THEN RAISE EXCEPTION 'PRESALE_BAD_REQUEST'; END IF;
  SELECT id INTO existing FROM public.presale_orders WHERE user_id = uid AND idempotency_key = _idempotency;
  IF existing IS NOT NULL THEN RETURN existing; END IF;

  SELECT * INTO ph FROM public.presale_phases WHERE id = _phase FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_UNAVAILABLE'; END IF;
  SELECT * INTO c FROM public.presale_campaigns WHERE id = ph.campaign_id FOR UPDATE;
  SELECT * INTO tk FROM public.tokens WHERE id = c.token_id;

  IF c.sandbox THEN
    IF NOT public.has_role(uid,'admin') THEN RAISE EXCEPTION 'PRESALE_UNAVAILABLE'; END IF;
  ELSE
    IF NOT coalesce((SELECT presale_sales_enabled FROM public.launch_controls WHERE id = 1), false) OR NOT public.launch_ready() THEN RAISE EXCEPTION 'PRESALE_SALES_DISABLED'; END IF;
    IF NOT c.visible OR NOT ph.visible OR NOT tk.visible OR tk.status = 'retired' THEN RAISE EXCEPTION 'PRESALE_UNAVAILABLE'; END IF;
  END IF;
  IF NOT public.presale_is_live(c.status, c.starts_at, c.ends_at) OR NOT public.presale_is_live(ph.status, ph.starts_at, ph.ends_at) THEN RAISE EXCEPTION 'PRESALE_NOT_LIVE'; END IF;
  IF ph.price_per_token IS NULL OR ph.allocation IS NULL THEN RAISE EXCEPTION 'PRESALE_UNAVAILABLE'; END IF;

  IF _qty IS NULL OR _qty <= 0 OR _qty <> round(_qty, tk.decimals) THEN RAISE EXCEPTION 'PRESALE_BAD_QTY'; END IF;
  IF ph.min_purchase IS NOT NULL AND _qty < ph.min_purchase THEN RAISE EXCEPTION 'PRESALE_BELOW_MIN'; END IF;
  IF ph.max_purchase IS NOT NULL AND _qty > ph.max_purchase THEN RAISE EXCEPTION 'PRESALE_ABOVE_MAX'; END IF;

  SELECT pm.* INTO m FROM public.payment_methods pm JOIN public.presale_phase_payment_methods x ON x.method_id = pm.id AND x.phase_id = ph.id WHERE pm.id = _method;
  IF NOT FOUND OR NOT m.enabled OR m.coming_soon THEN RAISE EXCEPTION 'PRESALE_METHOD_UNAVAILABLE'; END IF;
  IF upper(coalesce(nullif(m.asset, ''), m.currency)) <> c.price_currency THEN RAISE EXCEPTION 'PRESALE_METHOD_CURRENCY'; END IF;

  IF cc !~ '^[A-Z]{2}$' OR NOT EXISTS (SELECT 1 FROM public.presale_campaign_countries WHERE campaign_id = c.id AND country_code = cc) THEN RAISE EXCEPTION 'PRESALE_COUNTRY_NOT_ELIGIBLE'; END IF;
  IF NOT c.sandbox AND NOT EXISTS (SELECT 1 FROM public.geo_rules g WHERE g.country_code = cc AND g.status = 'allowed' AND g.legal_approved AND g.sale_enabled) THEN RAISE EXCEPTION 'PRESALE_COUNTRY_NOT_ELIGIBLE'; END IF;

  SELECT * INTO prof FROM public.profiles WHERE id = uid;
  need_level := greatest(CASE WHEN c.kyc_required THEN c.min_kyc_level ELSE 0 END, coalesce(ph.min_kyc_level, 0), m.min_kyc_level);
  IF (c.kyc_required AND coalesce(prof.kyc_status::text, 'none') <> 'approved') OR coalesce(prof.kyc_level, 0) < need_level THEN RAISE EXCEPTION 'PRESALE_KYC_REQUIRED'; END IF;

  UPDATE public.presale_orders SET status = 'expired', updated_at = now() WHERE phase_id = ph.id AND status = 'pending_payment' AND expires_at <= now();
  used := public.presale_phase_used(ph.id);
  IF used + _qty > ph.allocation THEN RAISE EXCEPTION 'PRESALE_ALLOCATION_EXCEEDED'; END IF;
  SELECT coalesce(sum(token_qty), 0) INTO user_phase FROM public.presale_orders WHERE phase_id = ph.id AND user_id = uid
    AND (status IN ('payment_submitted','payment_verified','allocated') OR (status = 'pending_payment' AND expires_at > now()));
  IF ph.per_user_max IS NOT NULL AND user_phase + _qty > ph.per_user_max THEN RAISE EXCEPTION 'PRESALE_USER_LIMIT'; END IF;
  SELECT coalesce(sum(token_qty) FILTER (WHERE user_id = uid), 0), coalesce(sum(token_qty), 0) INTO user_camp, camp_used FROM public.presale_orders WHERE campaign_id = c.id
    AND (status IN ('payment_submitted','payment_verified','allocated') OR (status = 'pending_payment' AND expires_at > now()));
  IF c.per_user_max IS NOT NULL AND user_camp + _qty > c.per_user_max THEN RAISE EXCEPTION 'PRESALE_USER_LIMIT'; END IF;
  IF c.total_allocation IS NOT NULL AND camp_used + _qty > c.total_allocation THEN RAISE EXCEPTION 'PRESALE_ALLOCATION_EXCEEDED'; END IF;

  SELECT order_expiry_hours INTO exp_hours FROM public.presale_settings WHERE id = 1;
  BEGIN
    INSERT INTO public.presale_orders (user_id, token_id, campaign_id, phase_id, token_qty, unit_price, price_currency, total_amount, payment_method_id, country_code, idempotency_key, sandbox, expires_at)
    VALUES (uid, tk.id, c.id, ph.id, _qty, ph.price_per_token, c.price_currency, _qty * ph.price_per_token, m.id, cc, _idempotency, c.sandbox, now() + make_interval(hours => coalesce(exp_hours, 48)))
    RETURNING id INTO nid;
  EXCEPTION WHEN unique_violation THEN
    SELECT id INTO nid FROM public.presale_orders WHERE user_id = uid AND idempotency_key = _idempotency;
  END;
  RETURN nid;
END $$;
REVOKE ALL ON FUNCTION public.place_presale_order(uuid, numeric, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_presale_order(uuid, numeric, text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_submit_reference(_order uuid, _reference text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.presale_orders; ref text := btrim(coalesce(_reference, ''));
BEGIN
  SELECT * INTO o FROM public.presale_orders WHERE id = _order FOR UPDATE;
  IF NOT FOUND OR o.user_id <> auth.uid() THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  IF o.status <> 'pending_payment' OR o.expires_at <= now() THEN RAISE EXCEPTION 'PRESALE_ORDER_CLOSED'; END IF;
  IF length(ref) NOT BETWEEN 4 AND 200 THEN RAISE EXCEPTION 'PRESALE_BAD_REFERENCE'; END IF;
  UPDATE public.presale_orders SET status = 'payment_submitted', verification_status = 'under_review', customer_reference = ref, customer_reference_at = now(), updated_at = now() WHERE id = _order;
END $$;
REVOKE ALL ON FUNCTION public.presale_submit_reference(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_submit_reference(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_cancel_order(_order uuid, _note text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.presale_orders; adm boolean := public.has_role(auth.uid(),'admin');
BEGIN
  SELECT * INTO o FROM public.presale_orders WHERE id = _order FOR UPDATE;
  IF NOT FOUND OR (o.user_id <> auth.uid() AND NOT adm) THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  IF NOT (o.status = 'pending_payment' OR (adm AND o.status = 'payment_submitted')) THEN RAISE EXCEPTION 'PRESALE_ORDER_CLOSED'; END IF;
  UPDATE public.presale_orders SET status = 'cancelled', updated_at = now(), admin_note = CASE WHEN adm THEN nullif(btrim(coalesce(_note, '')), '') ELSE admin_note END WHERE id = _order;
END $$;
REVOKE ALL ON FUNCTION public.presale_cancel_order(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_cancel_order(uuid, text) TO authenticated;

-- ---------- payment verification (manual reconciliation) ----------
CREATE OR REPLACE FUNCTION public.presale_record_verification(_order uuid, _source text, _reference text, _amount numeric, _asset text, _network text, _evidence text, _notes text, _reject boolean DEFAULT false) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.presale_orders; ph public.presale_phases; res text; uid uuid := auth.uid(); ref text := btrim(coalesce(_reference, ''));
BEGIN
  IF NOT public.has_role(uid,'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO o FROM public.presale_orders WHERE id = _order FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  IF o.status NOT IN ('pending_payment','payment_submitted') THEN RAISE EXCEPTION 'PRESALE_ORDER_CLOSED'; END IF;
  IF o.user_id = uid AND NOT o.sandbox THEN RAISE EXCEPTION 'PRESALE_SELF_VERIFY'; END IF;
  IF _source NOT IN ('block_explorer','bank_statement','provider_dashboard','provider_webhook','other') THEN RAISE EXCEPTION 'PRESALE_BAD_REQUEST'; END IF;
  IF _evidence IS NOT NULL AND btrim(_evidence) <> '' AND _evidence !~ '^https://' THEN RAISE EXCEPTION 'PRESALE_BAD_REQUEST'; END IF;
  IF _reject THEN
    IF coalesce(btrim(_notes), '') = '' THEN RAISE EXCEPTION 'PRESALE_NOTE_REQUIRED'; END IF;
    INSERT INTO public.presale_payment_verifications (order_id, source, external_reference, amount_received, asset, network, result, evidence_url, notes, verified_by)
    VALUES (o.id, _source, CASE WHEN length(ref) >= 4 THEN ref ELSE 'none' END, greatest(coalesce(_amount, 0), 0), upper(coalesce(nullif(btrim(_asset), ''), o.price_currency)), nullif(btrim(coalesce(_network, '')), ''), 'rejected', nullif(btrim(coalesce(_evidence, '')), ''), _notes, uid);
    UPDATE public.presale_orders SET status = 'rejected', verification_status = 'rejected', admin_note = _notes, updated_at = now() WHERE id = o.id;
    RETURN 'rejected';
  END IF;
  IF length(ref) < 4 OR _amount IS NULL OR _amount <= 0 THEN RAISE EXCEPTION 'PRESALE_BAD_REQUEST'; END IF;
  IF upper(btrim(coalesce(_asset, ''))) <> o.price_currency THEN RAISE EXCEPTION 'PRESALE_ASSET_MISMATCH'; END IF;
  res := CASE WHEN _amount < o.total_amount THEN 'underpaid' WHEN _amount > o.total_amount THEN 'overpaid' ELSE 'confirmed' END;
  IF res <> 'underpaid' THEN
    SELECT * INTO ph FROM public.presale_phases WHERE id = o.phase_id FOR UPDATE;
    IF public.presale_phase_used(ph.id, o.id) + o.token_qty > ph.allocation THEN RAISE EXCEPTION 'PRESALE_ALLOCATION_EXCEEDED'; END IF;
  END IF;
  BEGIN
    INSERT INTO public.presale_payment_verifications (order_id, source, external_reference, amount_received, asset, network, result, evidence_url, notes, verified_by)
    VALUES (o.id, _source, ref, _amount, o.price_currency, nullif(btrim(coalesce(_network, '')), ''), res, nullif(btrim(coalesce(_evidence, '')), ''), nullif(btrim(coalesce(_notes, '')), ''), uid);
  EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'PRESALE_REFERENCE_USED';
  END;
  IF res = 'underpaid' THEN
    UPDATE public.presale_orders SET verification_status = 'under_review', updated_at = now() WHERE id = o.id;
    RETURN res;
  END IF;
  UPDATE public.presale_orders SET status = 'payment_verified', verification_status = 'verified', updated_at = now() WHERE id = o.id;
  INSERT INTO public.presale_allocations (order_id, user_id, token_id, campaign_id, phase_id, token_qty, vesting_schedule_id, sandbox, created_by)
  VALUES (o.id, o.user_id, o.token_id, o.campaign_id, o.phase_id, o.token_qty, ph.vesting_schedule_id, o.sandbox, uid);
  IF public.presale_phase_sold(ph.id) >= ph.allocation AND ph.status = 'active' THEN
    PERFORM set_config('nile.presale_tx', 'on', true);
    UPDATE public.presale_phases SET status = 'sold_out' WHERE id = ph.id;
    PERFORM set_config('nile.presale_tx', 'off', true);
  END IF;
  RETURN res;
END $$;
REVOKE ALL ON FUNCTION public.presale_record_verification(uuid, text, text, numeric, text, text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_record_verification(uuid, text, text, numeric, text, text, text, text, boolean) TO authenticated;

-- ---------- allocations / distribution workflow ----------
CREATE OR REPLACE FUNCTION public.presale_decide_allocation(_id uuid, _approve boolean, _note text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.presale_allocations; distinct_req boolean;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO a FROM public.presale_allocations WHERE id = _id FOR UPDATE;
  IF NOT FOUND OR a.status NOT IN ('pending_approval','on_hold') THEN RAISE EXCEPTION 'PRESALE_ALLOCATION_CLOSED'; END IF;
  SELECT require_distinct_approver INTO distinct_req FROM public.presale_settings WHERE id = 1;
  IF _approve AND coalesce(distinct_req, true) AND NOT a.sandbox AND a.created_by = auth.uid() THEN RAISE EXCEPTION 'PRESALE_SAME_APPROVER'; END IF;
  IF NOT _approve AND coalesce(btrim(_note), '') = '' THEN RAISE EXCEPTION 'PRESALE_NOTE_REQUIRED'; END IF;
  UPDATE public.presale_allocations SET status = CASE WHEN _approve THEN 'approved' ELSE 'on_hold' END,
    approved_by = CASE WHEN _approve THEN auth.uid() END, approved_at = CASE WHEN _approve THEN now() END,
    note = coalesce(nullif(btrim(coalesce(_note, '')), ''), note), updated_at = now() WHERE id = _id;
  IF _approve THEN UPDATE public.presale_orders SET status = 'allocated', updated_at = now() WHERE id = a.order_id AND status = 'payment_verified'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.presale_decide_allocation(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_decide_allocation(uuid, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_generate_schedule(_allocation uuid) RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.presale_allocations; v public.vesting_schedules; dec int; tge numeric; rest numeric; n int; part numeric; i int; seqn int := 0; given numeric := 0;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO a FROM public.presale_allocations WHERE id = _allocation FOR UPDATE;
  IF NOT FOUND OR a.status <> 'approved' THEN RAISE EXCEPTION 'PRESALE_ALLOCATION_NOT_APPROVED'; END IF;
  IF EXISTS (SELECT 1 FROM public.presale_distribution_schedules WHERE allocation_id = a.id) THEN RAISE EXCEPTION 'PRESALE_SCHEDULE_EXISTS'; END IF;
  SELECT decimals INTO dec FROM public.tokens WHERE id = a.token_id;
  SELECT * INTO v FROM public.vesting_schedules WHERE id = a.vesting_schedule_id;
  IF v.id IS NULL OR v.tge_percent = 100 THEN
    INSERT INTO public.presale_distribution_schedules (allocation_id, seq, offset_days, token_qty) VALUES (a.id, 1, coalesce(v.cliff_days, 0), a.token_qty);
    seqn := 1;
  ELSE
    tge := trunc(a.token_qty * v.tge_percent / 100, dec);
    IF tge > 0 THEN seqn := 1; INSERT INTO public.presale_distribution_schedules (allocation_id, seq, offset_days, token_qty) VALUES (a.id, 1, 0, tge); END IF;
    rest := a.token_qty - tge;
    n := greatest(1, ceil(v.vesting_days::numeric / v.interval_days)::int);
    part := trunc(rest / n, dec);
    IF part <= 0 THEN n := 1; part := rest; END IF;
    FOR i IN 1..n LOOP
      seqn := seqn + 1;
      INSERT INTO public.presale_distribution_schedules (allocation_id, seq, offset_days, token_qty)
      VALUES (a.id, seqn, v.cliff_days + least(i * v.interval_days, v.vesting_days), CASE WHEN i = n THEN rest - given ELSE part END);
      given := given + part;
    END LOOP;
  END IF;
  UPDATE public.presale_allocations SET status = 'scheduled', updated_at = now() WHERE id = a.id;
  RETURN seqn;
END $$;
REVOKE ALL ON FUNCTION public.presale_generate_schedule(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_generate_schedule(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_set_schedule_status(_id uuid, _status text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.presale_distribution_schedules;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO s FROM public.presale_distribution_schedules WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  IF NOT ((s.status = 'scheduled' AND _status IN ('approved','on_hold','cancelled')) OR (s.status = 'approved' AND _status IN ('on_hold','cancelled','scheduled'))
          OR (s.status = 'on_hold' AND _status IN ('scheduled','cancelled'))) THEN RAISE EXCEPTION 'PRESALE_BAD_TRANSITION'; END IF;
  UPDATE public.presale_distribution_schedules SET status = _status,
    approved_by = CASE WHEN _status = 'approved' THEN auth.uid() ELSE NULL END, approved_at = CASE WHEN _status = 'approved' THEN now() ELSE NULL END, updated_at = now()
  WHERE id = _id;
END $$;
REVOKE ALL ON FUNCTION public.presale_set_schedule_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_set_schedule_status(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_record_distribution(_schedule uuid, _tx_hash text, _notes text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.presale_distribution_schedules; a public.presale_allocations; tk public.tokens;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'PRESALE_FORBIDDEN'; END IF;
  SELECT * INTO s FROM public.presale_distribution_schedules WHERE id = _schedule FOR UPDATE;
  IF NOT FOUND OR s.status <> 'approved' THEN RAISE EXCEPTION 'PRESALE_SCHEDULE_NOT_APPROVED'; END IF;
  SELECT * INTO a FROM public.presale_allocations WHERE id = s.allocation_id FOR UPDATE;
  SELECT * INTO tk FROM public.tokens WHERE id = a.token_id;
  IF a.sandbox THEN RAISE EXCEPTION 'PRESALE_SANDBOX_NO_DISTRIBUTION'; END IF;
  IF NOT coalesce((SELECT token_distribution_enabled FROM public.launch_controls WHERE id = 1), false) THEN RAISE EXCEPTION 'PRESALE_DISTRIBUTION_DISABLED'; END IF;
  IF tk.contract_status NOT IN ('deployed','verified') OR coalesce(btrim(tk.network), '') = '' OR tk.contract_address IS NULL THEN RAISE EXCEPTION 'PRESALE_TOKEN_NOT_DEPLOYED'; END IF;
  IF length(btrim(coalesce(_tx_hash, ''))) NOT BETWEEN 10 AND 200 THEN RAISE EXCEPTION 'PRESALE_BAD_REQUEST'; END IF;
  BEGIN
    INSERT INTO public.presale_distribution_records (schedule_id, token_qty, network, tx_hash, recorded_by, notes)
    VALUES (s.id, s.token_qty, tk.network, btrim(_tx_hash), auth.uid(), nullif(btrim(coalesce(_notes, '')), ''));
  EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'PRESALE_REFERENCE_USED';
  END;
  UPDATE public.presale_distribution_schedules SET status = 'distributed', updated_at = now() WHERE id = s.id;
  UPDATE public.presale_allocations SET status = CASE WHEN EXISTS (SELECT 1 FROM public.presale_distribution_schedules WHERE allocation_id = a.id AND status NOT IN ('distributed','cancelled')) THEN 'partially_distributed' ELSE 'distributed' END, updated_at = now()
  WHERE id = a.id;
END $$;
REVOKE ALL ON FUNCTION public.presale_record_distribution(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_record_distribution(uuid, text, text) TO authenticated;

-- ---------- read functions ----------
CREATE OR REPLACE FUNCTION public.presale_phase_stats() RETURNS TABLE(phase_id uuid, reserved numeric, sold numeric, orders bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT o.phase_id,
    coalesce(sum(o.token_qty) FILTER (WHERE o.status = 'payment_submitted' OR (o.status = 'pending_payment' AND o.expires_at > now())), 0),
    coalesce(sum(o.token_qty) FILTER (WHERE o.status IN ('payment_verified','allocated')), 0),
    count(*)
  FROM public.presale_orders o WHERE public.has_role(auth.uid(),'admin') GROUP BY o.phase_id
$$;
REVOKE ALL ON FUNCTION public.presale_phase_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_phase_stats() TO authenticated;

CREATE OR REPLACE FUNCTION public.presale_public_list(_symbol text DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'slug', c.slug, 'symbol', t.symbol, 'token_name', t.name, 'token_image', t.image_url,
      'title_fa', c.title_fa, 'title_en', c.title_en, 'summary_fa', c.summary_fa, 'summary_en', c.summary_en,
      'image_url', c.image_url, 'status', c.status, 'starts_at', c.starts_at, 'ends_at', c.ends_at, 'price_currency', c.price_currency,
      'phases', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'phase_no', p.phase_no, 'name_fa', p.name_fa, 'name_en', p.name_en, 'status', p.status,
          'price_per_token', p.price_per_token, 'starts_at', p.starts_at, 'ends_at', p.ends_at) ORDER BY p.phase_no), '[]'::jsonb)
        FROM public.presale_phases p WHERE p.campaign_id = c.id AND p.visible AND p.status IN ('scheduled','active','paused','sold_out','completed'))
    ) ORDER BY c.sort, c.created_at), '[]'::jsonb)
  FROM public.presale_campaigns c JOIN public.tokens t ON t.id = c.token_id
  WHERE c.visible AND NOT c.sandbox AND t.visible AND c.status IN ('scheduled','active','paused','sold_out','completed')
    AND (_symbol IS NULL OR t.symbol = upper(_symbol))
$$;
REVOKE ALL ON FUNCTION public.presale_public_list(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_public_list(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.presale_public_campaign(_symbol text, _slug text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.presale_campaigns; t public.tokens; adm boolean := public.has_role(auth.uid(),'admin'); pub boolean;
  st text[] := ARRAY['scheduled','active','paused','sold_out','completed'];
BEGIN
  SELECT * INTO t FROM public.tokens WHERE symbol = upper(_symbol);
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO c FROM public.presale_campaigns WHERE token_id = t.id AND slug = lower(_slug);
  IF NOT FOUND THEN RETURN NULL; END IF;
  pub := c.visible AND NOT c.sandbox AND t.visible AND c.status = ANY(st);
  IF NOT pub AND NOT adm THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'preview', NOT pub,
    'sales_enabled', CASE WHEN c.sandbox THEN adm ELSE coalesce((SELECT presale_sales_enabled FROM public.launch_controls WHERE id = 1), false) END,
    'campaign', to_jsonb(c) - 'admin_notes' - 'created_by' - 'approved_by',
    'token', jsonb_build_object('id', t.id, 'symbol', t.symbol, 'name', t.name, 'network', t.network, 'standard', t.standard, 'decimals', t.decimals,
      'max_supply', t.max_supply, 'status', t.status, 'contract_status', t.contract_status, 'visible', t.visible, 'sort', t.sort,
      'description_fa', t.description_fa, 'description_en', t.description_en, 'image_url', t.image_url, 'contract_public', t.contract_public,
      'contract_address', CASE WHEN t.contract_public THEN t.contract_address END),
    'phases', (SELECT coalesce(jsonb_agg((to_jsonb(p) - 'admin_notes') || jsonb_build_object(
        'sold', public.presale_phase_sold(p.id),
        'methods', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name_fa', m.name_fa, 'name_en', m.name_en, 'asset', m.asset, 'network', m.network, 'currency', m.currency, 'min_kyc_level', m.min_kyc_level) ORDER BY m.sort), '[]'::jsonb)
          FROM public.presale_phase_payment_methods x JOIN public.payment_methods m ON m.id = x.method_id WHERE x.phase_id = p.id AND m.enabled AND NOT m.coming_soon),
        'vesting', (SELECT jsonb_build_object('name_fa', v.name_fa, 'name_en', v.name_en, 'tge_percent', v.tge_percent, 'cliff_days', v.cliff_days, 'vesting_days', v.vesting_days, 'interval_days', v.interval_days)
          FROM public.vesting_schedules v WHERE v.id = p.vesting_schedule_id)
      ) ORDER BY p.phase_no), '[]'::jsonb)
      FROM public.presale_phases p WHERE p.campaign_id = c.id AND ((adm AND NOT pub) OR (p.visible AND p.status = ANY(st)))),
    'countries', (SELECT coalesce(jsonb_agg(x.country_code ORDER BY x.country_code), '[]'::jsonb) FROM public.presale_campaign_countries x WHERE x.campaign_id = c.id),
    'faqs', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'question_fa', f.question_fa, 'question_en', f.question_en, 'answer_fa', f.answer_fa, 'answer_en', f.answer_en) ORDER BY f.sort, f.created_at), '[]'::jsonb)
      FROM public.presale_campaign_faqs f WHERE f.campaign_id = c.id AND f.visible)
  );
END $$;
REVOKE ALL ON FUNCTION public.presale_public_campaign(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_public_campaign(text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.presale_my_orders() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id, 'order_no', o.order_no, 'status', o.status, 'verification_status', o.verification_status, 'token_qty', o.token_qty,
    'unit_price', o.unit_price, 'price_currency', o.price_currency, 'total_amount', o.total_amount, 'country_code', o.country_code,
    'customer_reference', o.customer_reference, 'expires_at', o.expires_at, 'created_at', o.created_at, 'admin_note', o.admin_note, 'sandbox', o.sandbox,
    'symbol', t.symbol, 'campaign_slug', c.slug, 'campaign_title_fa', c.title_fa, 'campaign_title_en', c.title_en,
    'phase_name_fa', p.name_fa, 'phase_name_en', p.name_en, 'phase_no', p.phase_no,
    'method', jsonb_build_object('id', m.id, 'name_fa', m.name_fa, 'name_en', m.name_en, 'asset', m.asset, 'network', m.network,
      'wallet_address', m.wallet_address, 'instructions_fa', m.instructions_fa, 'instructions_en', m.instructions_en),
    'allocation', (SELECT jsonb_build_object('status', a.status, 'token_qty', a.token_qty,
        'schedule', (SELECT coalesce(jsonb_agg(jsonb_build_object('seq', s.seq, 'offset_days', s.offset_days, 'due_at', s.due_at, 'token_qty', s.token_qty, 'status', s.status) ORDER BY s.seq), '[]'::jsonb)
          FROM public.presale_distribution_schedules s WHERE s.allocation_id = a.id))
      FROM public.presale_allocations a WHERE a.order_id = o.id)
  ) ORDER BY o.created_at DESC), '[]'::jsonb)
  FROM public.presale_orders o
  JOIN public.tokens t ON t.id = o.token_id
  JOIN public.presale_campaigns c ON c.id = o.campaign_id
  JOIN public.presale_phases p ON p.id = o.phase_id
  JOIN public.payment_methods m ON m.id = o.payment_method_id
  WHERE o.user_id = auth.uid()
$$;
REVOKE ALL ON FUNCTION public.presale_my_orders() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.presale_my_orders() TO authenticated;

-- ---------- audit ----------
CREATE TRIGGER presale_settings_audit AFTER UPDATE ON public.presale_settings FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER vesting_schedules_audit AFTER INSERT OR UPDATE OR DELETE ON public.vesting_schedules FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_campaigns_audit AFTER INSERT OR UPDATE OR DELETE ON public.presale_campaigns FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_campaign_countries_audit AFTER INSERT OR DELETE ON public.presale_campaign_countries FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_campaign_faqs_audit AFTER INSERT OR UPDATE OR DELETE ON public.presale_campaign_faqs FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_phases_audit AFTER INSERT OR UPDATE OR DELETE ON public.presale_phases FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_phase_methods_audit AFTER INSERT OR DELETE ON public.presale_phase_payment_methods FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_approvals_audit AFTER INSERT OR UPDATE ON public.presale_approvals FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_orders_audit AFTER INSERT OR UPDATE ON public.presale_orders FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_verifications_audit AFTER INSERT ON public.presale_payment_verifications FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_allocations_audit AFTER INSERT OR UPDATE ON public.presale_allocations FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_dist_schedules_audit AFTER INSERT OR UPDATE ON public.presale_distribution_schedules FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER presale_dist_records_audit AFTER INSERT ON public.presale_distribution_records FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();