ALTER TABLE public.crypto_assets ADD COLUMN price_quote_basis text;
ALTER TABLE public.invest_requests ADD COLUMN deposit_expected_amount numeric, ADD COLUMN deposit_currency text, ADD COLUMN deposit_quote_usd numeric;
ALTER TABLE public.crypto_sells ADD COLUMN payout_bank text;
CREATE OR REPLACE FUNCTION public.crypto_usd_price(_asset text) RETURNS numeric LANGUAGE plpgsql STABLE SET search_path=public AS $$
DECLARE price numeric;
BEGIN
 SELECT price_usd INTO price FROM public.crypto_assets WHERE symbol=upper(trim(_asset)) AND enabled AND price_quote_basis='USD' AND price_usd>0 AND price_usd::text NOT IN('NaN','Infinity','-Infinity') AND updated_at>now()-interval '15 minutes';
 IF price IS NULL THEN RAISE EXCEPTION 'quote_unavailable'; END IF;
 RETURN price;
END $$;
DO $patch$
DECLARE def text; old text:=E'IF a.is_stable_usd THEN rate := 1;\n    ELSE\n      SELECT price_usd INTO rate FROM crypto_assets WHERE symbol = m.asset AND price_usd > 0 AND updated_at > now() - interval ''15 minutes'';\n      IF rate IS NULL THEN RAISE EXCEPTION ''quote_unavailable''; END IF;\n    END IF;';
BEGIN
 SELECT pg_get_functiondef('public.create_payment(uuid,text,text)'::regprocedure) INTO def;
 IF position(old IN def)=0 THEN RAISE EXCEPTION 'Unexpected create_payment price logic'; END IF;
 def:=replace(def,old,'rate := public.crypto_usd_price(m.asset);');
 def:=replace(def,E'details := m.recipient_card || E''\n'' || coalesce(m.recipient_name,'''');',E'details := CASE WHEN m.kind=''bank_transfer'' THEN m.bank_details ELSE m.recipient_card || E''\n'' || coalesce(m.recipient_name,'''') END;');
 def:=replace(def,'rate := 1; cur := ''USD''; due := tot; details := m.bank_details;',E'cur := m.currency;\n      IF cur = ''USD'' THEN rate := 1; ELSE SELECT units_per_usd INTO rate FROM public.currency_quotes WHERE symbol=cur AND units_per_usd>0 AND quoted_at>now()-interval ''24 hours''; END IF;\n      IF rate IS NULL THEN RAISE EXCEPTION ''quote_unavailable''; END IF;\n      due := tot * rate; details := m.bank_details;');
 EXECUTE def;
 SELECT pg_get_functiondef('public.place_crypto_order(text,numeric,text,text)'::regprocedure) INTO def;
 def:=replace(def,'SELECT price_usd INTO p FROM public.crypto_assets WHERE symbol=_symbol AND enabled AND price_usd>0 AND updated_at>now()-interval ''15 minutes'';','p:=public.crypto_usd_price(_symbol);');
 def:=replace(def,'SELECT price_usd INTO quote FROM public.crypto_assets WHERE symbol=m.asset AND enabled AND price_usd>0 AND updated_at>now()-interval ''15 minutes'';','quote:=public.crypto_usd_price(m.asset);');
 EXECUTE def;
 SELECT pg_get_functiondef('public.place_crypto_sell(text,text,numeric,text)'::regprocedure) INTO def;
 def:=replace(def,'SELECT price_usd INTO p FROM crypto_assets WHERE symbol = _symbol AND enabled AND price_usd > 0;','p:=public.crypto_usd_price(_symbol);');
 def:=replace(def,'SELECT usd_rate INTO r FROM market WHERE id = 1;','SELECT usd_rate INTO r FROM market WHERE id = 1 AND usd_rate>0; IF r IS NULL THEN RAISE EXCEPTION ''quote_unavailable''; END IF;');
 EXECUTE def;
END $patch$;
CREATE OR REPLACE FUNCTION public.invest_payment_quote(_id uuid,_method text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.invest_requests; m public.payment_methods; asset text; usd numeric; due numeric; price numeric; cur text; dest text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
 SELECT * INTO r FROM public.invest_requests WHERE id=_id AND user_id=auth.uid(); IF r.id IS NULL THEN RAISE EXCEPTION 'request_not_found'; END IF;
 SELECT p.asset INTO asset FROM public.invest_plans p WHERE p.id=r.plan_id AND p.active; IF asset IS NULL THEN RAISE EXCEPTION 'plan_disabled'; END IF;
 SELECT * INTO m FROM public.payment_methods WHERE id=_method; IF m.id IS NULL OR NOT public.invest_method_usable(m) THEN RAISE EXCEPTION 'bad_method'; END IF;
 usd:=r.amount*public.crypto_usd_price(asset);
 usd:=usd*(1+m.fee_percent/100)+m.fee_fixed_usd;
 IF m.kind='crypto' THEN price:=public.crypto_usd_price(m.asset); due:=usd/price; cur:=m.asset; dest:=m.asset||' · '||m.network||' · '||m.wallet_address;
 ELSE
  cur:=m.currency;
  IF cur IN('IRR','IRT','TOMAN') THEN SELECT usd_rate+20000 INTO price FROM public.market WHERE id=1 AND usd_rate>0; cur:='IRT';
  ELSIF cur='USD' THEN price:=1;
  ELSE SELECT units_per_usd INTO price FROM public.currency_quotes WHERE symbol=cur AND units_per_usd>0 AND quoted_at>now()-interval '24 hours'; END IF;
  IF price IS NULL THEN RAISE EXCEPTION 'quote_unavailable'; END IF;
  due:=usd*price; dest:=CASE WHEN m.kind='card' THEN m.recipient_card||' · '||m.recipient_name ELSE m.bank_details END;
 END IF;
 RETURN jsonb_build_object('amount_due',due,'currency',cur,'amount_usd',usd,'destination',dest,'quoted_at',now());
END $$;
REVOKE ALL ON FUNCTION public.invest_payment_quote(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.invest_payment_quote(uuid,text) TO authenticated;
DO $patch$
DECLARE def text;
BEGIN
 SELECT pg_get_functiondef('public.submit_invest_deposit(uuid,text,numeric,text)'::regprocedure) INTO def;
 def:=replace(def,'DECLARE r public.invest_requests; m public.payment_methods;','DECLARE r public.invest_requests; m public.payment_methods; q jsonb;');
 def:=replace(def,'UPDATE public.invest_requests SET payment_method_id=m.id, payment_status=''awaiting'', deposit_reference=trim(_reference), deposit_amount=_amount, deposit_submitted_at=now() WHERE id=r.id;',E'q:=public.invest_payment_quote(_id,_method);\n UPDATE public.invest_requests SET payment_method_id=m.id, payment_status=''awaiting'', deposit_reference=trim(_reference), deposit_amount=_amount, deposit_submitted_at=now(), deposit_expected_amount=(q->>''amount_due'')::numeric,deposit_currency=q->>''currency'',deposit_quote_usd=(q->>''amount_usd'')::numeric WHERE id=r.id;');
 EXECUTE def;
END $patch$;
CREATE OR REPLACE FUNCTION public.guard_invest_quote_verification() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.payment_status='verified' AND (TG_OP='INSERT' OR OLD.payment_status IS DISTINCT FROM NEW.payment_status) AND NEW.deposit_expected_amount IS NOT NULL THEN
  IF coalesce(NEW.paid_amount,0)<NEW.deposit_expected_amount OR NEW.paid_amount::text IN('NaN','Infinity','-Infinity') OR upper(coalesce(NEW.paid_asset,''))<>upper(NEW.deposit_currency) THEN RAISE EXCEPTION 'payment_quote_mismatch'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER invest_quote_verification BEFORE INSERT OR UPDATE ON public.invest_requests FOR EACH ROW EXECUTE FUNCTION public.guard_invest_quote_verification();
CREATE OR REPLACE FUNCTION public.place_crypto_sell_rial(_symbol text,_network text,_qty numeric,_sheba text,_bank text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE new_id uuid;
BEGIN
 IF length(trim(coalesce(_bank,'')))<2 OR length(_bank)>100 THEN RAISE EXCEPTION 'bank_required'; END IF;
 new_id:=public.place_crypto_sell(_symbol,_network,_qty,_sheba);
 UPDATE public.crypto_sells SET payout_bank=trim(_bank) WHERE id=new_id;
 RETURN new_id;
END $$;
REVOKE ALL ON FUNCTION public.place_crypto_sell_rial(text,text,numeric,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.place_crypto_sell_rial(text,text,numeric,text,text) TO authenticated;