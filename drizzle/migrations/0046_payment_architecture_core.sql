CREATE TYPE public.payment_status AS ENUM ('created','pending','awaiting_payment','processing','completed','failed','expired','cancelled','refunded');

CREATE TABLE public.payment_providers (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9_]{2,40}$'),
  adapter text NOT NULL CHECK (adapter IN ('paypal','crypto_manual','none')),
  name_en text NOT NULL, name_fa text NOT NULL,
  description_en text, description_fa text,
  mode text NOT NULL DEFAULT 'sandbox' CHECK (mode IN ('sandbox','live')),
  enabled boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort int NOT NULL DEFAULT 100,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_providers TO authenticated;
GRANT ALL ON public.payment_providers TO service_role;
ALTER TABLE public.payment_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.payment_providers FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.payment_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  live_payments_allowed boolean NOT NULL DEFAULT false,
  default_expiry_minutes int NOT NULL DEFAULT 60 CHECK (default_expiry_minutes BETWEEN 5 AND 10080),
  max_payments_per_hour int NOT NULL DEFAULT 10 CHECK (max_payments_per_hour BETWEEN 1 AND 100),
  customer_note_en text, customer_note_fa text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.payment_settings TO authenticated;
GRANT ALL ON public.payment_settings TO service_role;
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read" ON public.payment_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.payment_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.payment_settings (id) VALUES (1);

CREATE TABLE public.crypto_networks (
  id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9_-]{2,20}$'),
  name text NOT NULL,
  family text NOT NULL CHECK (family IN ('evm','tron','bitcoin','solana','other')),
  explorer_tx_url text CHECK (explorer_tx_url IS NULL OR explorer_tx_url ~ '^https://\S+\{txid\}'),
  min_confirmations int NOT NULL DEFAULT 12 CHECK (min_confirmations BETWEEN 0 AND 1000),
  enabled boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 100,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.crypto_networks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crypto_networks TO authenticated;
GRANT ALL ON public.crypto_networks TO service_role;
ALTER TABLE public.crypto_networks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read enabled" ON public.crypto_networks FOR SELECT TO anon, authenticated USING (enabled OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin write" ON public.crypto_networks FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.crypto_network_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id text NOT NULL REFERENCES public.crypto_networks(id) ON UPDATE CASCADE ON DELETE CASCADE,
  asset text NOT NULL CHECK (asset ~ '^[A-Z0-9]{2,10}$'),
  is_native boolean NOT NULL DEFAULT false,
  contract_address text CHECK (contract_address IS NULL OR contract_address ~ '^[A-Za-z0-9]{20,100}$'),
  decimals int CHECK (decimals IS NULL OR decimals BETWEEN 0 AND 36),
  is_stable_usd boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (network_id, asset)
);
GRANT SELECT ON public.crypto_network_assets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crypto_network_assets TO authenticated;
GRANT ALL ON public.crypto_network_assets TO service_role;
ALTER TABLE public.crypto_network_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read enabled" ON public.crypto_network_assets FOR SELECT TO anon, authenticated USING (enabled OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin write" ON public.crypto_network_assets FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.crypto_networks (id, name, family, explorer_tx_url, min_confirmations, sort) VALUES
 ('TRC20','TRON (TRC20)','tron','https://tronscan.org/#/transaction/{txid}',20,10),
 ('BEP20','BNB Smart Chain (BEP20)','evm','https://bscscan.com/tx/{txid}',15,20),
 ('ERC20','Ethereum (ERC20)','evm','https://etherscan.io/tx/{txid}',12,30),
 ('Polygon','Polygon PoS','evm','https://polygonscan.com/tx/{txid}',64,40),
 ('SOL','Solana','solana','https://solscan.io/tx/{txid}',32,50),
 ('BTC','Bitcoin','bitcoin','https://mempool.space/tx/{txid}',3,60);

INSERT INTO public.crypto_network_assets (network_id, asset, is_native, is_stable_usd)
SELECT DISTINCT m.network, m.asset,
  (m.network, m.asset) IN (('BTC','BTC'),('SOL','SOL'),('ERC20','ETH'),('BEP20','BNB'),('TRC20','TRX')),
  m.asset IN ('USDT','USDC')
FROM public.payment_methods m
WHERE m.kind = 'crypto' AND m.network IN (SELECT id FROM public.crypto_networks) AND m.asset ~ '^[A-Z0-9]{2,10}$'
ON CONFLICT (network_id, asset) DO NOTHING;

-- Crypto methods are validated against the admin-managed network/asset registry (replaces the fixed list)
CREATE OR REPLACE FUNCTION public.guard_payment_method_config() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$ BEGIN
IF NEW.kind='crypto' AND (NEW.enabled OR NEW.invest_enabled) THEN
 IF nullif(trim(NEW.wallet_address),'') IS NULL OR NOT EXISTS (SELECT 1 FROM crypto_network_assets a WHERE a.network_id = NEW.network AND a.asset = NEW.asset) THEN RAISE EXCEPTION 'Explicit supported asset/network and wallet required'; END IF;
END IF;
IF NEW.kind='card' AND NEW.enabled AND (TG_OP='INSERT' OR NEW.recipient_card IS DISTINCT FROM OLD.recipient_card OR NEW.recipient_name IS DISTINCT FROM OLD.recipient_name) THEN
 IF NEW.recipient_card !~ '^[0-9]{16}$' OR nullif(trim(NEW.recipient_name),'') IS NULL THEN RAISE EXCEPTION 'Iranian recipient card and account holder required'; END IF;
END IF;
RETURN NEW; END $function$;

ALTER TABLE public.payment_methods
  ADD COLUMN provider_id text REFERENCES public.payment_providers(id) ON UPDATE CASCADE,
  ADD COLUMN visible boolean NOT NULL DEFAULT true,
  ADD COLUMN description_en text,
  ADD COLUMN description_fa text,
  ADD COLUMN min_amount_usd numeric(20,2) CHECK (min_amount_usd IS NULL OR min_amount_usd >= 0),
  ADD COLUMN max_amount_usd numeric(20,2) CHECK (max_amount_usd IS NULL OR max_amount_usd > 0),
  ADD COLUMN fee_percent numeric(6,3) NOT NULL DEFAULT 0 CHECK (fee_percent >= 0 AND fee_percent <= 20),
  ADD COLUMN fee_fixed_usd numeric(20,2) NOT NULL DEFAULT 0 CHECK (fee_fixed_usd >= 0 AND fee_fixed_usd <= 1000),
  ADD COLUMN expiry_minutes int CHECK (expiry_minutes IS NULL OR expiry_minutes BETWEEN 5 AND 10080),
  ADD COLUMN confirmations_required int CHECK (confirmations_required IS NULL OR confirmations_required BETWEEN 0 AND 1000);

CREATE TABLE public.payment_method_categories (
  method_id text NOT NULL REFERENCES public.payment_methods(id) ON UPDATE CASCADE ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (method_id, category_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_method_categories TO authenticated;
GRANT ALL ON public.payment_method_categories TO service_role;
ALTER TABLE public.payment_method_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all" ON public.payment_method_categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.payment_providers (id, adapter, name_en, name_fa, description_en, description_fa, mode, enabled, config, sort) VALUES
 ('paypal','paypal','PayPal','پی‌پال','Official PayPal Orders API through the server. Needs a connected PayPal account and a successful sandbox test before going live.','API رسمی پی‌پال از طریق سرور. پیش از فعال‌سازی واقعی به حساب پی‌پال متصل و آزمایش موفق در حالت تست نیاز دارد.','sandbox',false,'{"sandbox_secret_env":"PAYPAL_API_KEY","live_secret_env":null,"webhook_id_sandbox":null,"webhook_id_live":null}',10),
 ('crypto_manual','crypto_manual','Crypto transfer (verified)','انتقال ارز دیجیتال (با تأیید)','Customer sends to the configured network address; payment completes only after an administrator verifies the transaction on the block explorer.','مشتری به آدرس همان شبکه واریز می‌کند؛ پرداخت فقط پس از بررسی تراکنش در بلاک‌اکسپلورر توسط مدیر تکمیل می‌شود.','sandbox',true,'{}',20),
 ('unassigned','none','Not integrated yet','هنوز متصل نشده','Methods listed for the future; they cannot take payments until an integration exists.','روش‌هایی که برای آینده فهرست شده‌اند؛ تا اتصال واقعی ساخته نشود پرداختی نمی‌گیرند.','sandbox',false,'{}',90);

UPDATE public.payment_methods SET provider_id = CASE
  WHEN id = 'intl-paypal' OR provider = 'paypal' THEN 'paypal'
  WHEN kind = 'crypto' THEN 'crypto_manual'
  ELSE 'unassigned' END;
UPDATE public.payment_methods SET currency = 'USD' WHERE id = 'intl-paypal';

CREATE SEQUENCE public.order_ref_seq START 100001;
CREATE SEQUENCE public.payment_ref_seq START 100001;
ALTER TABLE public.orders
  ADD COLUMN reference text UNIQUE DEFAULT ('NO-' || to_char(now(),'YYMMDD') || '-' || nextval('public.order_ref_seq')),
  ADD COLUMN amount_usd numeric(20,2) CHECK (amount_usd IS NULL OR amount_usd > 0);
UPDATE public.orders o SET amount_usd = round(p.price_usd * o.qty, 2) FROM public.products p WHERE p.sku = o.sku AND p.price_usd IS NOT NULL AND o.amount_usd IS NULL;

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE DEFAULT ('NP-' || to_char(now(),'YYMMDD') || '-' || nextval('public.payment_ref_seq')),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL,
  method_id text NOT NULL REFERENCES public.payment_methods(id) ON UPDATE CASCADE,
  provider_id text NOT NULL REFERENCES public.payment_providers(id) ON UPDATE CASCADE,
  adapter text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('sandbox','live')),
  status public.payment_status NOT NULL DEFAULT 'created',
  amount_usd numeric(20,2) NOT NULL CHECK (amount_usd > 0),
  fee_usd numeric(20,2) NOT NULL DEFAULT 0 CHECK (fee_usd >= 0),
  total_usd numeric(20,2) NOT NULL CHECK (total_usd > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z0-9]{2,10}$'),
  amount_due numeric(38,18) NOT NULL CHECK (amount_due > 0),
  quote_rate_usd numeric(38,18),
  asset text, network text, pay_to_address text, contract_address text,
  provider_ref text, capture_ref text,
  txid text, txid_submitted_at timestamptz,
  received_amount numeric(38,18), confirmations int,
  verification_method text CHECK (verification_method IS NULL OR verification_method IN ('provider_api','admin_explorer','chain_verifier')),
  verified_by uuid, verified_at timestamptz,
  expires_at timestamptz,
  completed_at timestamptz,
  failure_reason text,
  idempotency_key text NOT NULL CHECK (char_length(idempotency_key) BETWEEN 8 AND 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);
CREATE UNIQUE INDEX payments_provider_ref_uq ON public.payments (provider_id, provider_ref) WHERE provider_ref IS NOT NULL;
CREATE UNIQUE INDEX payments_txid_uq ON public.payments (network, txid) WHERE txid IS NOT NULL;
CREATE UNIQUE INDEX payments_one_open_per_order ON public.payments (order_id) WHERE status IN ('created','pending','awaiting_payment','processing');
CREATE INDEX payments_status_idx ON public.payments (status, created_at DESC);
CREATE INDEX payments_user_idx ON public.payments (user_id, created_at DESC);
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.payments FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.payment_events (
  id bigserial PRIMARY KEY,
  payment_id uuid REFERENCES public.payments(id) ON DELETE CASCADE,
  provider_id text,
  source text NOT NULL CHECK (source IN ('system','customer','admin','provider_webhook','provider_api')),
  event_type text NOT NULL,
  provider_event_id text,
  from_status public.payment_status,
  to_status public.payment_status,
  actor uuid,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX payment_events_provider_event_uq ON public.payment_events (provider_id, provider_event_id) WHERE provider_event_id IS NOT NULL;
CREATE INDEX payment_events_payment_idx ON public.payment_events (payment_id, created_at);
GRANT SELECT ON public.payment_events TO authenticated;
GRANT ALL ON public.payment_events TO service_role;
GRANT USAGE ON SEQUENCE public.payment_events_id_seq TO service_role;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read" ON public.payment_events FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER payment_providers_audit AFTER INSERT OR UPDATE OR DELETE ON public.payment_providers FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER payment_settings_audit AFTER INSERT OR UPDATE OR DELETE ON public.payment_settings FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER crypto_networks_audit AFTER INSERT OR UPDATE OR DELETE ON public.crypto_networks FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER crypto_network_assets_audit AFTER INSERT OR UPDATE OR DELETE ON public.crypto_network_assets FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER payment_method_categories_audit AFTER INSERT OR UPDATE OR DELETE ON public.payment_method_categories FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();

CREATE OR REPLACE FUNCTION public.payment_providers_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF NEW.mode = 'live' THEN
    IF NOT coalesce((SELECT live_payments_allowed FROM payment_settings WHERE id = 1), false) THEN RAISE EXCEPTION 'live_not_allowed'; END IF;
    IF NEW.adapter = 'none' THEN RAISE EXCEPTION 'live_not_allowed'; END IF;
    IF NEW.adapter = 'paypal' AND coalesce(NEW.config->>'live_secret_env','') !~ '^PAYPAL_API_KEY(_[0-9]{1,2})?$' THEN RAISE EXCEPTION 'live_credential_missing'; END IF;
  END IF;
  IF NEW.adapter = 'none' AND NEW.enabled THEN RAISE EXCEPTION 'provider_not_integrated'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payment_providers_guard BEFORE INSERT OR UPDATE ON public.payment_providers FOR EACH ROW EXECUTE FUNCTION public.payment_providers_guard();

CREATE OR REPLACE FUNCTION public.payment_settings_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF NOT NEW.live_payments_allowed AND OLD.live_payments_allowed THEN
    UPDATE payment_providers SET mode = 'sandbox' WHERE mode = 'live';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payment_settings_guard BEFORE UPDATE ON public.payment_settings FOR EACH ROW EXECUTE FUNCTION public.payment_settings_guard();

CREATE OR REPLACE FUNCTION public.payment_transition_ok(_from public.payment_status, _to public.payment_status) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _from
    WHEN 'created' THEN _to IN ('pending','awaiting_payment','processing','completed','failed','expired','cancelled')
    WHEN 'pending' THEN _to IN ('processing','completed','failed','expired','cancelled')
    WHEN 'awaiting_payment' THEN _to IN ('processing','completed','failed','expired','cancelled')
    WHEN 'processing' THEN _to IN ('completed','failed','cancelled')
    WHEN 'completed' THEN _to = 'refunded'
    ELSE false END
$$;

CREATE OR REPLACE FUNCTION public.txid_format_ok(_family text, _txid text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _family
    WHEN 'evm' THEN _txid ~ '^0x[0-9a-f]{64}$'
    WHEN 'tron' THEN _txid ~ '^[0-9a-f]{64}$'
    WHEN 'bitcoin' THEN _txid ~ '^[0-9a-f]{64}$'
    WHEN 'solana' THEN _txid ~ '^[1-9A-HJ-NP-Za-km-z]{64,100}$'
    ELSE _txid ~ '^[A-Za-z0-9]{16,128}$' END
$$;

CREATE OR REPLACE FUNCTION public._payment_set_status(_payment uuid, _to public.payment_status, _source text, _event text, _actor uuid, _detail jsonb DEFAULT '{}'::jsonb, _failure text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments;
BEGIN
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.status = _to THEN RETURN; END IF;
  IF NOT payment_transition_ok(r.status, _to) THEN RAISE EXCEPTION 'invalid_transition'; END IF;
  UPDATE payments SET status = _to, updated_at = now(),
    failure_reason = CASE WHEN _to IN ('failed','cancelled','expired') THEN coalesce(_failure, failure_reason) ELSE failure_reason END
  WHERE id = _payment;
  INSERT INTO payment_events (payment_id, provider_id, source, event_type, from_status, to_status, actor, detail)
  VALUES (_payment, r.provider_id, _source, _event, r.status, _to, _actor, coalesce(_detail,'{}'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public._payment_complete(_payment uuid, _verification text, _actor uuid, _source text, _capture_ref text, _detail jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments; o orders;
BEGIN
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.status = 'completed' THEN RETURN false; END IF;
  IF NOT payment_transition_ok(r.status, 'completed') THEN RAISE EXCEPTION 'invalid_transition'; END IF;
  UPDATE payments SET status = 'completed', completed_at = now(), updated_at = now(),
    verification_method = _verification, verified_by = _actor, verified_at = now(),
    capture_ref = coalesce(_capture_ref, capture_ref)
  WHERE id = _payment;
  INSERT INTO payment_events (payment_id, provider_id, source, event_type, from_status, to_status, actor, detail)
  VALUES (_payment, r.provider_id, _source, 'completed', r.status, 'completed', _actor, coalesce(_detail,'{}'::jsonb));
  SELECT * INTO o FROM orders WHERE id = r.order_id FOR UPDATE;
  IF o.status = 'pending_payment' THEN
    UPDATE orders SET status = 'paid', paid_at = now(), pay_ref = r.reference WHERE id = o.id;
  ELSE
    INSERT INTO payment_events (payment_id, provider_id, source, event_type, actor, detail)
    VALUES (_payment, r.provider_id, 'system', 'order_not_pending_review', _actor, jsonb_build_object('order_status', o.status));
  END IF;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.payments_expire_stale() RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int := 0; rec record; is_admin boolean := has_role(auth.uid(),'admin'); svc boolean := coalesce(auth.role(), '') = 'service_role';
BEGIN
  IF auth.uid() IS NULL AND NOT svc THEN RETURN 0; END IF;
  FOR rec IN SELECT id FROM payments WHERE status IN ('created','pending','awaiting_payment') AND expires_at < now()
      AND (is_admin OR svc OR user_id = auth.uid()) LIMIT 500 LOOP
    PERFORM _payment_set_status(rec.id, 'expired', 'system', 'expired', NULL, '{}'::jsonb, 'expired');
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.payment_method_ok(_method text, _sku text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM payment_methods m
    JOIN payment_providers pr ON pr.id = m.provider_id AND pr.enabled AND pr.adapter <> 'none'
    LEFT JOIN products p ON p.sku = _sku
    WHERE m.id = _method AND m.enabled AND m.visible
      AND (NOT EXISTS (SELECT 1 FROM payment_method_categories c WHERE c.method_id = m.id)
           OR EXISTS (SELECT 1 FROM payment_method_categories c WHERE c.method_id = m.id AND c.category_id = p.category_id))
      AND (m.kind <> 'crypto' OR EXISTS (SELECT 1 FROM crypto_networks n JOIN crypto_network_assets a ON a.network_id = n.id AND a.asset = m.asset AND a.enabled WHERE n.id = m.network AND n.enabled))
  )
$$;

CREATE OR REPLACE FUNCTION public.checkout_methods(_sku text)
RETURNS TABLE (id text, kind text, adapter text, name_en text, name_fa text, description_en text, description_fa text, instructions_en text, instructions_fa text, asset text, network text, min_kyc_level int, min_amount_usd numeric, max_amount_usd numeric, fee_percent numeric, fee_fixed_usd numeric, is_live boolean, sort int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.kind, pr.adapter, m.name_en, m.name_fa, m.description_en, m.description_fa, m.instructions_en, m.instructions_fa, m.asset, m.network, m.min_kyc_level,
         m.min_amount_usd, m.max_amount_usd, m.fee_percent, m.fee_fixed_usd,
         (pr.mode = 'live' AND coalesce((SELECT live_payments_allowed FROM payment_settings WHERE id = 1), false)) AS is_live, m.sort
  FROM payment_methods m JOIN payment_providers pr ON pr.id = m.provider_id
  WHERE payment_method_ok(m.id, _sku)
  ORDER BY pr.sort, m.sort
$$;

CREATE OR REPLACE FUNCTION public.create_payment(_order uuid, _method text, _key text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); o orders; m payment_methods; pr payment_providers; s payment_settings; net crypto_networks; a crypto_network_assets;
  existing uuid; lvl int; amt numeric; fee numeric; tot numeric; due numeric; rate numeric; pid uuid; is_admin boolean; open_p payments; mins int;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF _key IS NULL OR char_length(_key) NOT BETWEEN 8 AND 80 THEN RAISE EXCEPTION 'invalid_request'; END IF;
  SELECT id INTO existing FROM payments WHERE user_id = uid AND idempotency_key = _key;
  IF existing IS NOT NULL THEN RETURN existing; END IF;
  SELECT * INTO s FROM payment_settings WHERE id = 1;
  IF (SELECT count(*) FROM payments WHERE user_id = uid AND created_at > now() - interval '1 hour') >= s.max_payments_per_hour THEN RAISE EXCEPTION 'rate_limited'; END IF;
  PERFORM payments_expire_stale();
  SELECT * INTO o FROM orders WHERE id = _order FOR UPDATE;
  IF o.id IS NULL OR o.user_id <> uid THEN RAISE EXCEPTION 'order_not_found'; END IF;
  IF o.status <> 'pending_payment' THEN RAISE EXCEPTION 'order_not_payable'; END IF;
  IF NOT payment_method_ok(_method, o.sku) THEN RAISE EXCEPTION 'payment_unavailable'; END IF;
  SELECT * INTO m FROM payment_methods WHERE id = _method;
  SELECT * INTO pr FROM payment_providers WHERE id = m.provider_id;
  is_admin := has_role(uid, 'admin');
  IF NOT (pr.mode = 'live' AND s.live_payments_allowed) AND NOT is_admin THEN RAISE EXCEPTION 'payments_not_live'; END IF;
  SELECT CASE WHEN kyc_status = 'approved' THEN greatest(kyc_level,1) ELSE 0 END INTO lvl FROM profiles WHERE id = uid;
  IF coalesce(lvl,0) < m.min_kyc_level THEN RAISE EXCEPTION 'kyc_level_low'; END IF;
  amt := o.amount_usd;
  IF amt IS NULL THEN RAISE EXCEPTION 'usd_price_missing'; END IF;
  IF m.min_amount_usd IS NOT NULL AND amt < m.min_amount_usd THEN RAISE EXCEPTION 'amount_below_min'; END IF;
  IF m.max_amount_usd IS NOT NULL AND amt > m.max_amount_usd THEN RAISE EXCEPTION 'amount_above_max'; END IF;
  fee := round(amt * m.fee_percent / 100 + m.fee_fixed_usd, 2);
  tot := amt + fee;
  SELECT * INTO open_p FROM payments WHERE order_id = o.id AND status IN ('created','pending','awaiting_payment','processing') FOR UPDATE;
  IF open_p.id IS NOT NULL THEN
    IF open_p.status = 'processing' THEN RAISE EXCEPTION 'payment_in_progress'; END IF;
    PERFORM _payment_set_status(open_p.id, 'cancelled', 'customer', 'replaced', uid, jsonb_build_object('new_method', _method), 'replaced_by_new_payment');
  END IF;
  mins := coalesce(m.expiry_minutes, s.default_expiry_minutes);
  IF pr.adapter = 'crypto_manual' THEN
    SELECT * INTO net FROM crypto_networks WHERE id = m.network AND enabled;
    SELECT * INTO a FROM crypto_network_assets WHERE network_id = m.network AND asset = m.asset AND enabled;
    IF net.id IS NULL OR a.id IS NULL THEN RAISE EXCEPTION 'payment_unavailable'; END IF;
    IF coalesce(trim(m.wallet_address),'') = '' THEN RAISE EXCEPTION 'address_missing'; END IF;
    IF NOT a.is_native AND a.contract_address IS NULL THEN RAISE EXCEPTION 'contract_missing'; END IF;
    IF a.is_stable_usd THEN rate := 1;
    ELSE
      SELECT price_usd INTO rate FROM crypto_assets WHERE symbol = m.asset AND price_usd > 0 AND updated_at > now() - interval '15 minutes';
      IF rate IS NULL THEN RAISE EXCEPTION 'quote_unavailable'; END IF;
    END IF;
    due := round(tot / rate, 8);
    INSERT INTO payments (order_id, user_id, method_id, provider_id, adapter, mode, status, amount_usd, fee_usd, total_usd, currency, amount_due, quote_rate_usd, asset, network, pay_to_address, contract_address, expires_at, idempotency_key)
    VALUES (o.id, uid, m.id, pr.id, pr.adapter, pr.mode, 'awaiting_payment', amt, fee, tot, m.asset, due, rate, m.asset, m.network, trim(m.wallet_address), a.contract_address, now() + make_interval(mins => mins), _key)
    RETURNING id INTO pid;
  ELSIF pr.adapter = 'paypal' THEN
    INSERT INTO payments (order_id, user_id, method_id, provider_id, adapter, mode, status, amount_usd, fee_usd, total_usd, currency, amount_due, expires_at, idempotency_key)
    VALUES (o.id, uid, m.id, pr.id, pr.adapter, pr.mode, 'created', amt, fee, tot, 'USD', tot, now() + make_interval(mins => greatest(mins, 180)), _key)
    RETURNING id INTO pid;
  ELSE
    RAISE EXCEPTION 'payment_unavailable';
  END IF;
  INSERT INTO payment_events (payment_id, provider_id, source, event_type, to_status, actor, detail)
  VALUES (pid, pr.id, 'customer', 'created', CASE WHEN pr.adapter = 'paypal' THEN 'created'::payment_status ELSE 'awaiting_payment'::payment_status END, uid, jsonb_build_object('mode', pr.mode, 'method', m.id));
  RETURN pid;
END $$;

CREATE OR REPLACE FUNCTION public.payment_submit_txid(_payment uuid, _txid text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); r payments; fam text; tx text := trim(coalesce(_txid,''));
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL OR r.user_id <> uid THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.adapter <> 'crypto_manual' THEN RAISE EXCEPTION 'invalid_request'; END IF;
  IF r.status <> 'awaiting_payment' THEN RAISE EXCEPTION 'invalid_transition'; END IF;
  IF r.expires_at < now() THEN RAISE EXCEPTION 'payment_expired'; END IF;
  SELECT family INTO fam FROM crypto_networks WHERE id = r.network;
  IF fam IN ('evm','tron','bitcoin') THEN tx := lower(tx); END IF;
  IF fam = 'tron' AND tx ~ '^0x' THEN tx := substr(tx, 3); END IF;
  IF NOT txid_format_ok(fam, tx) THEN RAISE EXCEPTION 'invalid_txid'; END IF;
  IF EXISTS (SELECT 1 FROM payments WHERE network = r.network AND txid = tx AND id <> r.id) THEN RAISE EXCEPTION 'txid_used'; END IF;
  UPDATE payments SET txid = tx, txid_submitted_at = now(), updated_at = now() WHERE id = r.id;
  PERFORM _payment_set_status(r.id, 'processing', 'customer', 'txid_submitted', uid, jsonb_build_object('txid', tx));
END $$;

CREATE OR REPLACE FUNCTION public.payment_cancel_mine(_payment uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments;
BEGIN
  SELECT * INTO r FROM payments WHERE id = _payment;
  IF r.id IS NULL OR r.user_id <> auth.uid() THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.status NOT IN ('created','pending','awaiting_payment') THEN RAISE EXCEPTION 'invalid_transition'; END IF;
  PERFORM _payment_set_status(r.id, 'cancelled', 'customer', 'cancelled_by_customer', auth.uid(), '{}'::jsonb, 'cancelled_by_customer');
END $$;

CREATE OR REPLACE FUNCTION public.payment_admin_verify_crypto(_payment uuid, _received numeric, _confirmations int, _note text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments; need int;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.adapter <> 'crypto_manual' THEN RAISE EXCEPTION 'invalid_request'; END IF;
  IF r.status <> 'processing' OR r.txid IS NULL THEN RAISE EXCEPTION 'txid_required'; END IF;
  IF _received IS NULL OR _received < r.amount_due THEN RAISE EXCEPTION 'amount_short'; END IF;
  SELECT coalesce(m.confirmations_required, n.min_confirmations) INTO need FROM payment_methods m LEFT JOIN crypto_networks n ON n.id = r.network WHERE m.id = r.method_id;
  IF _confirmations IS NULL OR _confirmations < coalesce(need, 0) THEN RAISE EXCEPTION 'confirmations_low'; END IF;
  UPDATE payments SET received_amount = _received, confirmations = _confirmations, updated_at = now() WHERE id = r.id;
  PERFORM _payment_complete(r.id, 'admin_explorer', auth.uid(), 'admin', NULL,
    jsonb_build_object('received', _received, 'confirmations', _confirmations, 'note', left(coalesce(_note,''), 500), 'txid', r.txid));
END $$;

CREATE OR REPLACE FUNCTION public.payment_admin_set_status(_payment uuid, _status public.payment_status, _reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF _status NOT IN ('failed','cancelled','refunded') THEN RAISE EXCEPTION 'invalid_transition'; END IF;
  IF coalesce(trim(_reason),'') = '' THEN RAISE EXCEPTION 'reason_required'; END IF;
  PERFORM _payment_set_status(_payment, _status, 'admin', 'admin_' || _status::text, auth.uid(), jsonb_build_object('reason', left(_reason, 500)), left(_reason, 500));
END $$;

CREATE OR REPLACE FUNCTION public.payment_provider_update(_payment uuid, _status public.payment_status, _provider_ref text, _event text, _detail jsonb DEFAULT '{}'::jsonb, _failure text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments;
BEGIN
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF _provider_ref IS NOT NULL THEN
    IF r.provider_ref IS NOT NULL AND r.provider_ref <> _provider_ref THEN RAISE EXCEPTION 'ref_mismatch'; END IF;
    UPDATE payments SET provider_ref = _provider_ref, updated_at = now() WHERE id = r.id;
  END IF;
  IF _status IS NOT NULL AND _status <> r.status THEN
    PERFORM _payment_set_status(r.id, _status, 'provider_api', _event, NULL, _detail, _failure);
  ELSE
    INSERT INTO payment_events (payment_id, provider_id, source, event_type, actor, detail) VALUES (r.id, r.provider_id, 'provider_api', _event, NULL, coalesce(_detail,'{}'::jsonb));
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.payment_provider_complete(_payment uuid, _provider_ref text, _capture_ref text, _amount numeric, _currency text, _source text, _detail jsonb DEFAULT '{}'::jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments; src text := CASE WHEN _source = 'provider_webhook' THEN 'provider_webhook' ELSE 'provider_api' END;
BEGIN
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.provider_ref IS DISTINCT FROM _provider_ref THEN RAISE EXCEPTION 'ref_mismatch'; END IF;
  IF upper(coalesce(_currency,'')) <> r.currency OR _amount IS DISTINCT FROM r.total_usd THEN
    INSERT INTO payment_events (payment_id, provider_id, source, event_type, detail)
    VALUES (r.id, r.provider_id, src, 'amount_mismatch', jsonb_build_object('amount', _amount, 'currency', _currency));
    RETURN false;
  END IF;
  RETURN _payment_complete(r.id, 'provider_api', NULL, src, _capture_ref, _detail);
END $$;

CREATE OR REPLACE FUNCTION public.payment_webhook_seen(_provider text, _event_id text, _event_type text, _payment uuid, _detail jsonb DEFAULT '{}'::jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO payment_events (payment_id, provider_id, source, event_type, provider_event_id, detail)
  VALUES (_payment, _provider, 'provider_webhook', left(_event_type, 80), left(_event_id, 120), coalesce(_detail,'{}'::jsonb));
  RETURN true;
EXCEPTION WHEN unique_violation THEN
  RETURN false;
END $$;

CREATE OR REPLACE FUNCTION public.place_order(_sku text, _qty integer, _payment text, _region text DEFAULT NULL::text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare uid uuid := auth.uid(); price numeric; st int; open boolean; maxq int; oid uuid; lvl int; need int; needs_region boolean; reg text; usd numeric;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select case when kyc_status='approved' then greatest(kyc_level,1) else 0 end into lvl from profiles where id = uid;
  if coalesce(lvl,0) < 1 then raise exception 'kyc_required'; end if;
  select cp.buy_price, cp.sales_open, cp.max_per_order into price, open, maxq from current_prices() cp where cp.sku = _sku;
  if price is null then raise exception 'unknown_product'; end if;
  if _qty < 1 or _qty > maxq then raise exception 'invalid_qty'; end if;
  if not open then raise exception 'sales_closed'; end if;
  if not payment_method_ok(_payment, _sku) then raise exception 'payment_unavailable'; end if;
  select min_kyc_level into need from payment_methods where id = _payment;
  if lvl < need then raise exception 'kyc_level_low'; end if;
  select requires_region, price_usd into needs_region, usd from products where sku = _sku;
  if needs_region then
    select code into reg from gift_card_regions where code = upper(trim(coalesce(_region,''))) and active;
    if reg is null then raise exception 'invalid_region'; end if;
  end if;
  update products set stock = stock - _qty where sku = _sku and stock >= _qty returning stock into st;
  if st is null then raise exception 'out_of_stock'; end if;
  insert into orders (user_id, sku, qty, unit_price, total, branch, pickup_code, delivery_method, payment_method, region, amount_usd)
  values (uid, _sku, _qty, price, price*_qty, 'digital', lpad((floor(random()*1000000))::int::text, 6, '0'), 'digital', _payment, reg, case when usd is null then null else round(usd*_qty, 2) end)
  returning id into oid;
  return oid;
end $function$;

REVOKE EXECUTE ON FUNCTION public._payment_set_status(uuid, public.payment_status, text, text, uuid, jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._payment_complete(uuid, text, uuid, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_provider_update(uuid, public.payment_status, text, text, jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_provider_complete(uuid, text, text, numeric, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_webhook_seen(text, text, text, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.payment_provider_update(uuid, public.payment_status, text, text, jsonb, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.payment_provider_complete(uuid, text, text, numeric, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.payment_webhook_seen(text, text, text, uuid, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public._payment_set_status(uuid, public.payment_status, text, text, uuid, jsonb, text) TO service_role;
GRANT EXECUTE ON FUNCTION public._payment_complete(uuid, text, uuid, text, text, jsonb) TO service_role;
REVOKE EXECUTE ON FUNCTION public.create_payment(uuid, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.payment_submit_txid(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.payment_cancel_mine(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.payment_admin_verify_crypto(uuid, numeric, int, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.payment_admin_set_status(uuid, public.payment_status, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.payments_expire_stale() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_payment(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.payment_submit_txid(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.payment_cancel_mine(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.payment_admin_verify_crypto(uuid, numeric, int, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.payment_admin_set_status(uuid, public.payment_status, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.payments_expire_stale() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.checkout_methods(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.payment_method_ok(text, text) TO anon, authenticated, service_role;