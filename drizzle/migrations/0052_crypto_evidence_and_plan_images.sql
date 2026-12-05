ALTER TABLE public.invest_plans ADD COLUMN image_url text, ADD COLUMN logo_url text;
ALTER TABLE public.crypto_orders ADD COLUMN receipt_path text, ADD COLUMN receipt_reference text, ADD COLUMN pay_to_details text, ADD COLUMN amount_due numeric, ADD COLUMN pay_currency text, ADD COLUMN verified_amount numeric, ADD COLUMN verification_reference text, ADD COLUMN verified_by uuid, ADD COLUMN verified_at timestamptz, ADD COLUMN payout_reference text, ADD COLUMN completed_at timestamptz;
ALTER TABLE public.crypto_sells ADD COLUMN receipt_path text, ADD COLUMN receipt_reference text, ADD COLUMN verified_amount numeric, ADD COLUMN verification_reference text, ADD COLUMN verified_by uuid, ADD COLUMN verified_at timestamptz, ADD COLUMN completed_at timestamptz;
CREATE OR REPLACE FUNCTION public.crypto_method_usable(m public.payment_methods) RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT m.enabled AND m.visible AND NOT m.coming_soon AND 'shop'=ANY(m.scopes) AND EXISTS(SELECT 1 FROM public.payment_providers p WHERE p.id=m.provider_id AND p.enabled AND p.mode='live' AND ((m.kind='crypto' AND p.adapter='crypto_manual' AND length(trim(coalesce(m.wallet_address,'')))>=10 AND length(trim(coalesce(m.network,'')))>0 AND length(trim(coalesce(m.asset,'')))>0) OR (p.adapter='manual_receipt' AND ((m.kind='card' AND trim(coalesce(m.recipient_card,''))<>'' AND trim(coalesce(m.recipient_name,''))<>'') OR (m.kind='bank_transfer' AND trim(coalesce(m.bank_details,''))<>'')))))
$$;
CREATE OR REPLACE FUNCTION public.crypto_checkout_methods() RETURNS SETOF public.payment_methods LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT m.* FROM public.payment_methods m WHERE public.crypto_method_usable(m) ORDER BY m.sort $$;
REVOKE ALL ON FUNCTION public.crypto_checkout_methods() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crypto_checkout_methods() TO authenticated;
CREATE OR REPLACE FUNCTION public.place_crypto_order(_symbol text,_amount_usd numeric,_method_id text,_receive_wallet text) RETURNS public.crypto_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p numeric; m public.payment_methods; lvl int; r public.crypto_orders; due numeric; cur text; dest text; quote numeric;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
 IF _amount_usd IS NULL OR _amount_usd<1 OR _amount_usd::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'bad_amount'; END IF;
 IF length(trim(coalesce(_receive_wallet,'')))<10 OR length(_receive_wallet)>200 THEN RAISE EXCEPTION 'bad_wallet'; END IF;
 SELECT price_usd INTO p FROM public.crypto_assets WHERE symbol=_symbol AND enabled AND price_usd>0 AND updated_at>now()-interval '15 minutes';
 IF p IS NULL THEN RAISE EXCEPTION 'no_price'; END IF;
 SELECT * INTO m FROM public.payment_methods WHERE id=_method_id;
 IF m.id IS NULL OR NOT public.crypto_method_usable(m) THEN RAISE EXCEPTION 'bad_method'; END IF;
 SELECT kyc_level INTO lvl FROM public.profiles WHERE id=auth.uid();
 IF coalesce(lvl,0)<m.min_kyc_level THEN RAISE EXCEPTION 'kyc_required'; END IF;
 IF (m.min_amount_usd IS NOT NULL AND _amount_usd<m.min_amount_usd) OR (m.max_amount_usd IS NOT NULL AND _amount_usd>m.max_amount_usd) THEN RAISE EXCEPTION 'bad_amount'; END IF;
 IF m.kind='crypto' THEN
  SELECT price_usd INTO quote FROM public.crypto_assets WHERE symbol=m.asset AND enabled AND price_usd>0 AND updated_at>now()-interval '15 minutes';
  IF quote IS NULL THEN RAISE EXCEPTION 'no_price'; END IF;
  due:=(_amount_usd*(1+m.fee_percent/100)+m.fee_fixed_usd)/quote; cur:=m.asset; dest:=m.asset||' · '||m.network||' · '||m.wallet_address;
 ELSE
  cur:=m.currency; dest:=CASE WHEN m.kind='card' THEN m.recipient_card||' · '||m.recipient_name ELSE m.bank_details END;
  IF cur IN ('IRR','IRT','TOMAN') THEN
   SELECT usd_rate+20000 INTO quote FROM public.market WHERE id=1 AND usd_rate>0;
   cur:='IRT';
  ELSIF cur='USD' THEN quote:=1;
  ELSE SELECT units_per_usd INTO quote FROM public.currency_quotes WHERE symbol=cur AND units_per_usd>0 AND quoted_at>now()-interval '24 hours'; END IF;
  IF quote IS NULL THEN RAISE EXCEPTION 'no_price'; END IF;
  due:=(_amount_usd*(1+m.fee_percent/100)+m.fee_fixed_usd)*quote;
 END IF;
 INSERT INTO public.crypto_orders(user_id,symbol,amount_usd,price_usd,coin_qty,method_id,receive_wallet,pay_to_details,amount_due,pay_currency) VALUES(auth.uid(),_symbol,_amount_usd,p,_amount_usd/p,_method_id,trim(_receive_wallet),dest,due,cur) RETURNING * INTO r;
 RETURN r;
END $$;
CREATE OR REPLACE FUNCTION public.crypto_submit_evidence(_side text,_id uuid,_reference text,_path text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ref text:=trim(coalesce(_reference,''));
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
 IF length(ref)<10 OR length(ref)>200 THEN RAISE EXCEPTION 'bad_tx'; END IF;
 IF _path IS NOT NULL AND NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='payment-receipts' AND name=_path AND split_part(name,'/',1)=auth.uid()::text) THEN RAISE EXCEPTION 'bad_receipt'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(lower(ref),0));
 IF EXISTS(SELECT 1 FROM public.crypto_orders WHERE lower(coalesce(receipt_reference,tx_hash))=lower(ref) AND NOT(_side='buy' AND id=_id)) OR EXISTS(SELECT 1 FROM public.crypto_sells WHERE lower(coalesce(receipt_reference,tx_hash))=lower(ref) AND NOT(_side='sell' AND id=_id)) THEN RAISE EXCEPTION 'tx_used'; END IF;
 IF _side='buy' THEN
  UPDATE public.crypto_orders SET receipt_reference=ref,receipt_path=_path,tx_hash=CASE WHEN pay_currency NOT IN ('IRT','USD','EUR','GBP','AED') THEN ref ELSE NULL END,status='awaiting_review' WHERE id=_id AND user_id=auth.uid() AND status='pending_payment';
 ELSIF _side='sell' THEN
  UPDATE public.crypto_sells SET receipt_reference=ref,receipt_path=_path,tx_hash=ref,status='deposited',updated_at=now() WHERE id=_id AND user_id=auth.uid() AND status='accepted' AND trim(coalesce(deposit_address,''))<>'';
 ELSE RAISE EXCEPTION 'bad_state'; END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'bad_state'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.crypto_submit_evidence(text,uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crypto_submit_evidence(text,uuid,text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.submit_crypto_tx(_id uuid,_tx text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.crypto_submit_evidence('buy',_id,_tx,NULL); END $$;
CREATE OR REPLACE FUNCTION public.submit_sell_tx(_id uuid,_tx text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.crypto_submit_evidence('sell',_id,_tx,NULL); END $$;
CREATE OR REPLACE FUNCTION public.guard_crypto_trade() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_TABLE_NAME='crypto_orders' THEN
  IF (NEW.user_id,NEW.symbol,NEW.amount_usd,NEW.price_usd,NEW.coin_qty,NEW.method_id,NEW.receive_wallet,NEW.pay_to_details,NEW.amount_due,NEW.pay_currency) IS DISTINCT FROM (OLD.user_id,OLD.symbol,OLD.amount_usd,OLD.price_usd,OLD.coin_qty,OLD.method_id,OLD.receive_wallet,OLD.pay_to_details,OLD.amount_due,OLD.pay_currency) THEN RAISE EXCEPTION 'immutable_quote'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT ((OLD.status='pending_payment' AND NEW.status IN ('awaiting_review','cancelled')) OR (OLD.status='awaiting_review' AND NEW.status IN ('paid','pending_payment','cancelled')) OR (OLD.status='paid' AND NEW.status='sent')) THEN RAISE EXCEPTION 'bad_state'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='paid' AND (NOT public.has_role(auth.uid(),'admin') OR trim(coalesce(NEW.receipt_reference,NEW.tx_hash,''))='' OR NEW.amount_due IS NULL OR coalesce(NEW.verified_amount,0)<NEW.amount_due OR length(trim(coalesce(NEW.verification_reference,'')))<10) THEN RAISE EXCEPTION 'verification_required'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='sent' AND (NOT public.has_role(auth.uid(),'admin') OR length(trim(coalesce(NEW.payout_reference,'')))<10) THEN RAISE EXCEPTION 'payout_reference_required'; END IF;
 ELSE
  IF (NEW.user_id,NEW.symbol,NEW.network,NEW.coin_qty,NEW.price_usd,NEW.payout_toman,NEW.sheba) IS DISTINCT FROM (OLD.user_id,OLD.symbol,OLD.network,OLD.coin_qty,OLD.price_usd,OLD.payout_toman,OLD.sheba) THEN RAISE EXCEPTION 'immutable_quote'; END IF;
  IF NEW.deposit_address IS DISTINCT FROM OLD.deposit_address AND OLD.status<>'requested' THEN RAISE EXCEPTION 'immutable_destination'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT ((OLD.status='requested' AND NEW.status IN ('accepted','rejected')) OR (OLD.status='accepted' AND NEW.status IN ('deposited','rejected')) OR (OLD.status='deposited' AND NEW.status IN ('verified','accepted','rejected')) OR (OLD.status='verified' AND NEW.status='paid')) THEN RAISE EXCEPTION 'bad_state'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='accepted' AND length(trim(coalesce(NEW.deposit_address,'')))<10 THEN RAISE EXCEPTION 'bad_wallet'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='verified' AND (NOT public.has_role(auth.uid(),'admin') OR trim(coalesce(NEW.receipt_reference,NEW.tx_hash,''))='' OR coalesce(NEW.verified_amount,0)<NEW.coin_qty OR length(trim(coalesce(NEW.verification_reference,'')))<10) THEN RAISE EXCEPTION 'verification_required'; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status='paid' AND (NOT public.has_role(auth.uid(),'admin') OR length(trim(coalesce(NEW.bank_ref,'')))<10) THEN RAISE EXCEPTION 'payout_reference_required'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER crypto_orders_guard BEFORE UPDATE ON public.crypto_orders FOR EACH ROW EXECUTE FUNCTION public.guard_crypto_trade();
CREATE TRIGGER crypto_sells_guard BEFORE UPDATE ON public.crypto_sells FOR EACH ROW EXECUTE FUNCTION public.guard_crypto_trade();
CREATE OR REPLACE FUNCTION public.crypto_admin_confirm(_side text,_id uuid,_stage text,_amount numeric,_reference text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
 IF length(trim(coalesce(_reference,'')))<10 OR length(_reference)>200 THEN RAISE EXCEPTION 'evidence_required'; END IF;
 IF _stage='verify' AND (_amount IS NULL OR _amount<=0 OR _amount::text IN ('NaN','Infinity','-Infinity')) THEN RAISE EXCEPTION 'bad_amount'; END IF;
 IF _side='buy' AND _stage='verify' THEN UPDATE public.crypto_orders SET verified_amount=_amount,verification_reference=trim(_reference),verified_by=auth.uid(),verified_at=now(),status='paid' WHERE id=_id AND status='awaiting_review';
 ELSIF _side='buy' AND _stage='complete' THEN UPDATE public.crypto_orders SET payout_reference=trim(_reference),completed_at=now(),status='sent' WHERE id=_id AND status='paid';
 ELSIF _side='sell' AND _stage='verify' THEN UPDATE public.crypto_sells SET verified_amount=_amount,verification_reference=trim(_reference),verified_by=auth.uid(),verified_at=now(),status='verified',updated_at=now() WHERE id=_id AND status='deposited';
 ELSIF _side='sell' AND _stage='complete' THEN UPDATE public.crypto_sells SET bank_ref=trim(_reference),completed_at=now(),status='paid',updated_at=now() WHERE id=_id AND status='verified';
 ELSE RAISE EXCEPTION 'bad_state'; END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'bad_state'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.crypto_admin_confirm(text,uuid,text,numeric,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.crypto_admin_confirm(text,uuid,text,numeric,text) TO authenticated;
CREATE TRIGGER crypto_orders_audit AFTER UPDATE ON public.crypto_orders FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER crypto_sells_audit AFTER UPDATE ON public.crypto_sells FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE OR REPLACE FUNCTION public.site_file_is_public(_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 WITH u AS(SELECT '/api/public/file/'||_path AS url)
 SELECT _path ~ '^[A-Za-z0-9_-]+/[A-Za-z0-9._-]+$' AND (
 EXISTS(SELECT 1 FROM public.tokens t,u WHERE t.visible AND t.image_url=u.url)
 OR EXISTS(SELECT 1 FROM public.token_documents d LEFT JOIN public.tokens t ON t.id=d.token_id,u WHERE d.published AND d.url=u.url AND (d.token_id IS NULL OR t.visible))
 OR EXISTS(SELECT 1 FROM public.landing_settings s,u WHERE s.token_image_url=u.url OR s.site_logo_url=u.url)
 OR EXISTS(SELECT 1 FROM public.menu_items m,u WHERE m.visible AND m.href=u.url)
 OR EXISTS(SELECT 1 FROM public.presale_campaigns c JOIN public.tokens t ON t.id=c.token_id,u WHERE c.visible AND NOT c.sandbox AND t.visible AND c.image_url=u.url)
 OR EXISTS(SELECT 1 FROM public.landing_items li,u WHERE li.visible AND li.image_url=u.url)
 OR EXISTS(SELECT 1 FROM public.products p,u WHERE p.active AND p.image_url=u.url)
 OR EXISTS(SELECT 1 FROM public.categories c,u WHERE c.active AND c.image_url=u.url)
 OR EXISTS(SELECT 1 FROM public.invest_plans p,u WHERE p.active AND (p.image_url=u.url OR p.logo_url=u.url)))
$$;