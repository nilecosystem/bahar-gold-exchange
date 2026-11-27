ALTER TABLE public.payment_providers DROP CONSTRAINT payment_providers_adapter_check;
ALTER TABLE public.payment_providers ADD CONSTRAINT payment_providers_adapter_check CHECK (adapter IN ('paypal','crypto_manual','manual_receipt','none'));
INSERT INTO public.payment_providers (id, adapter, name_en, name_fa, description_en, description_fa, mode, enabled, sort)
VALUES ('manual_receipt','manual_receipt','Bank transfer with receipt','واریز بانکی با رسید','Customer transfers to the shown account and uploads a receipt; an administrator approves it.','مشتری به حساب نمایش‌داده‌شده واریز می‌کند و رسید را بارگذاری می‌کند؛ مدیر آن را تأیید می‌کند.','live',true,15)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.payment_methods
  ADD COLUMN region text NOT NULL DEFAULT 'international' CHECK (region IN ('iran','international','crypto')),
  ADD COLUMN scopes text[] NOT NULL DEFAULT '{shop,invest,presale}' CHECK (scopes <@ '{shop,invest,presale}'::text[]),
  ADD COLUMN bank_details text CHECK (bank_details IS NULL OR char_length(bank_details) <= 2000);
UPDATE public.payment_methods SET region = CASE WHEN kind = 'crypto' OR currency = 'CRYPTO' THEN 'crypto' WHEN currency = 'IRR' THEN 'iran' ELSE 'international' END;
UPDATE public.payment_methods SET provider_id = 'manual_receipt' WHERE kind = 'card' OR id = 'card_transfer';
UPDATE public.payment_methods SET kind = 'card' WHERE id = 'card_transfer';

CREATE OR REPLACE FUNCTION public.payment_methods_sync_scopes() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.invest_enabled := NEW.enabled AND 'invest' = ANY(NEW.scopes);
  IF NEW.kind = 'bank_transfer' AND NEW.enabled AND nullif(trim(coalesce(NEW.bank_details,'')),'') IS NULL THEN RAISE EXCEPTION 'Bank account details required'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER a_payment_methods_sync_scopes BEFORE INSERT OR UPDATE ON public.payment_methods FOR EACH ROW EXECUTE FUNCTION public.payment_methods_sync_scopes();
UPDATE public.payment_methods SET scopes = scopes WHERE NOT (kind = 'crypto' AND enabled AND coalesce(trim(wallet_address),'') = '');

ALTER TABLE public.payments
  ADD COLUMN receipt_path text CHECK (receipt_path IS NULL OR char_length(receipt_path) <= 300),
  ADD COLUMN receipt_reference text CHECK (receipt_reference IS NULL OR char_length(receipt_reference) <= 200),
  ADD COLUMN receipt_submitted_at timestamptz,
  ADD COLUMN pay_to_details text;
ALTER TABLE public.payments DROP CONSTRAINT payments_verification_method_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_verification_method_check CHECK (verification_method IS NULL OR verification_method IN ('provider_api','admin_explorer','chain_verifier','admin_receipt'));
ALTER TABLE public.invest_requests ADD COLUMN deposit_receipt_path text CHECK (deposit_receipt_path IS NULL OR char_length(deposit_receipt_path) <= 300);

CREATE OR REPLACE FUNCTION public.kyc_exempt_sku(_sku text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM products p JOIN categories c ON c.id = p.category_id WHERE p.sku = _sku AND c.storefront_group = 'gift_cards')
$$;

CREATE OR REPLACE FUNCTION public.payment_method_ok(_method text, _sku text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM payment_methods m
    JOIN payment_providers pr ON pr.id = m.provider_id AND pr.enabled AND pr.adapter <> 'none'
    LEFT JOIN products p ON p.sku = _sku
    WHERE m.id = _method AND m.enabled AND m.visible AND 'shop' = ANY(m.scopes)
      AND (NOT EXISTS (SELECT 1 FROM payment_method_categories c WHERE c.method_id = m.id)
           OR EXISTS (SELECT 1 FROM payment_method_categories c WHERE c.method_id = m.id AND c.category_id = p.category_id))
      AND (m.kind <> 'crypto' OR EXISTS (SELECT 1 FROM crypto_networks n JOIN crypto_network_assets a ON a.network_id = n.id AND a.asset = m.asset AND a.enabled WHERE n.id = m.network AND n.enabled))
      AND (pr.adapter <> 'manual_receipt' OR (m.kind = 'card' AND m.recipient_card ~ '^[0-9]{16}$') OR (m.kind = 'bank_transfer' AND nullif(trim(coalesce(m.bank_details,'')),'') IS NOT NULL))
  )
$$;

DROP FUNCTION public.checkout_methods(text);
CREATE FUNCTION public.checkout_methods(_sku text)
RETURNS TABLE(id text, kind text, adapter text, region text, name_en text, name_fa text, description_en text, description_fa text, instructions_en text, instructions_fa text, asset text, network text, min_kyc_level integer, min_amount_usd numeric, max_amount_usd numeric, fee_percent numeric, fee_fixed_usd numeric, is_live boolean, sort integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.kind, pr.adapter, m.region, m.name_en, m.name_fa, m.description_en, m.description_fa, m.instructions_en, m.instructions_fa, m.asset, m.network,
         CASE WHEN kyc_exempt_sku(_sku) THEN 0 ELSE m.min_kyc_level END,
         m.min_amount_usd, m.max_amount_usd, m.fee_percent, m.fee_fixed_usd,
         (pr.mode = 'live' AND coalesce((SELECT live_payments_allowed FROM payment_settings WHERE id = 1), false)) AS is_live, m.sort
  FROM payment_methods m JOIN payment_providers pr ON pr.id = m.provider_id
  WHERE payment_method_ok(m.id, _sku)
  ORDER BY CASE m.region WHEN 'iran' THEN 1 WHEN 'international' THEN 2 ELSE 3 END, pr.sort, m.sort
$$;
GRANT EXECUTE ON FUNCTION public.checkout_methods(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.place_order(_sku text, _qty integer, _payment text, _region text DEFAULT NULL::text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare uid uuid := auth.uid(); price numeric; st int; open boolean; maxq int; oid uuid; lvl int; need int; needs_region boolean; reg text; usd numeric; exempt boolean;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  exempt := kyc_exempt_sku(_sku);
  select case when kyc_status='approved' then greatest(kyc_level,1) else 0 end into lvl from profiles where id = uid;
  lvl := coalesce(lvl,0);
  if lvl < 1 and not exempt then raise exception 'kyc_required'; end if;
  select cp.buy_price, cp.sales_open, cp.max_per_order into price, open, maxq from current_prices() cp where cp.sku = _sku;
  if price is null then raise exception 'unknown_product'; end if;
  if _qty < 1 or _qty > maxq then raise exception 'invalid_qty'; end if;
  if not open then raise exception 'sales_closed'; end if;
  if not payment_method_ok(_payment, _sku) then raise exception 'payment_unavailable'; end if;
  select min_kyc_level into need from payment_methods where id = _payment;
  if lvl < need and not exempt then raise exception 'kyc_level_low'; end if;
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

CREATE OR REPLACE FUNCTION public.create_payment(_order uuid, _method text, _key text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE uid uuid := auth.uid(); o orders; m payment_methods; pr payment_providers; s payment_settings; net crypto_networks; a crypto_network_assets;
  existing uuid; lvl int; amt numeric; fee numeric; tot numeric; due numeric; rate numeric; pid uuid; is_admin boolean; open_p payments; mins int; cur text; details text;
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
  IF coalesce(lvl,0) < m.min_kyc_level AND NOT kyc_exempt_sku(o.sku) THEN RAISE EXCEPTION 'kyc_level_low'; END IF;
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
  ELSIF pr.adapter = 'manual_receipt' THEN
    IF m.region = 'iran' OR m.currency = 'IRR' THEN
      SELECT usd_rate + 20000 INTO rate FROM market WHERE id = 1 AND usd_rate > 0;
      IF rate IS NULL THEN RAISE EXCEPTION 'quote_unavailable'; END IF;
      cur := 'IRT'; due := ceil(tot * rate);
      details := m.recipient_card || E'\n' || coalesce(m.recipient_name,'');
    ELSE
      rate := 1; cur := 'USD'; due := tot; details := m.bank_details;
    END IF;
    IF nullif(trim(coalesce(details,'')),'') IS NULL THEN RAISE EXCEPTION 'address_missing'; END IF;
    INSERT INTO payments (order_id, user_id, method_id, provider_id, adapter, mode, status, amount_usd, fee_usd, total_usd, currency, amount_due, quote_rate_usd, pay_to_details, expires_at, idempotency_key)
    VALUES (o.id, uid, m.id, pr.id, pr.adapter, pr.mode, 'awaiting_payment', amt, fee, tot, cur, due, rate, details, now() + make_interval(mins => greatest(mins, 1440)), _key)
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
END $function$;

CREATE OR REPLACE FUNCTION public.payment_submit_receipt(_payment uuid, _path text, _reference text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments; uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL OR r.user_id <> uid THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.adapter <> 'manual_receipt' OR r.status <> 'awaiting_payment' THEN RAISE EXCEPTION 'invalid_request'; END IF;
  IF r.expires_at IS NOT NULL AND r.expires_at < now() THEN RAISE EXCEPTION 'expired'; END IF;
  IF _path IS NULL OR _path !~ ('^' || uid::text || '/[A-Za-z0-9._-]{1,120}$') THEN RAISE EXCEPTION 'receipt_required'; END IF;
  IF nullif(trim(coalesce(_reference,'')),'') IS NULL OR char_length(_reference) > 200 THEN RAISE EXCEPTION 'reference_required'; END IF;
  UPDATE payments SET receipt_path = _path, receipt_reference = trim(_reference), receipt_submitted_at = now(), updated_at = now() WHERE id = r.id;
  PERFORM _payment_set_status(r.id, 'processing', 'customer', 'receipt_submitted', uid, jsonb_build_object('reference', trim(_reference)));
END $$;
GRANT EXECUTE ON FUNCTION public.payment_submit_receipt(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.payment_admin_verify_receipt(_payment uuid, _received numeric, _note text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r payments;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT * INTO r FROM payments WHERE id = _payment FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'unknown_payment'; END IF;
  IF r.adapter <> 'manual_receipt' OR r.status <> 'processing' OR r.receipt_path IS NULL THEN RAISE EXCEPTION 'receipt_required'; END IF;
  IF _received IS NULL OR _received < r.amount_due THEN RAISE EXCEPTION 'amount_short'; END IF;
  UPDATE payments SET received_amount = _received, updated_at = now() WHERE id = r.id;
  PERFORM _payment_complete(r.id, 'admin_receipt', auth.uid(), 'admin', NULL,
    jsonb_build_object('received', _received, 'reference', r.receipt_reference, 'note', left(coalesce(_note,''), 500)));
END $$;
GRANT EXECUTE ON FUNCTION public.payment_admin_verify_receipt(uuid, numeric, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_invest_deposit(_id uuid, _method text, _amount numeric, _reference text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE r public.invest_requests; m public.payment_methods;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO r FROM public.invest_requests WHERE id=_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR r.status<>'new' OR r.payment_status NOT IN ('unpaid','awaiting') THEN RAISE EXCEPTION 'Request is not awaiting a deposit'; END IF;
 IF _amount IS NULL OR _amount<=0 OR _amount='NaN'::numeric OR _amount='Infinity'::numeric OR nullif(trim(_reference),'') IS NULL OR length(_reference)>200 THEN RAISE EXCEPTION 'Valid amount and reference required'; END IF;
 SELECT * INTO m FROM public.payment_methods WHERE id=_method AND enabled AND 'invest' = ANY(scopes) AND kind IN ('crypto','card','bank_transfer');
 IF NOT FOUND THEN RAISE EXCEPTION 'Manual investment payment method unavailable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.invest_plans WHERE id=r.plan_id AND active) THEN RAISE EXCEPTION 'Plan is disabled'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND kyc_status='approved' AND kyc_level>=m.min_kyc_level) THEN RAISE EXCEPTION 'Approved identity verification required'; END IF;
 UPDATE public.invest_requests SET payment_method_id=m.id, payment_status='awaiting', deposit_reference=trim(_reference), deposit_amount=_amount, deposit_submitted_at=now() WHERE id=r.id;
END $function$;

CREATE OR REPLACE FUNCTION public.attach_invest_receipt(_id uuid, _path text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _path IS NULL OR _path !~ ('^' || auth.uid()::text || '/[A-Za-z0-9._-]{1,120}$') THEN RAISE EXCEPTION 'receipt_required'; END IF;
  UPDATE invest_requests SET deposit_receipt_path = _path WHERE id = _id AND user_id = auth.uid() AND status = 'new' AND payment_status IN ('unpaid','awaiting');
  IF NOT FOUND THEN RAISE EXCEPTION 'Request is not awaiting a deposit'; END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.attach_invest_receipt(uuid, text) TO authenticated;

CREATE POLICY "receipts own upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'payment-receipts' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "receipts own or admin read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'payment-receipts' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(),'admin')));