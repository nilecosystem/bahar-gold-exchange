CREATE OR REPLACE FUNCTION public.invest_method_usable(m public.payment_methods) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT m.enabled AND m.invest_enabled AND m.visible AND NOT m.coming_soon AND 'invest' = ANY(m.scopes)
  AND CASE m.kind WHEN 'crypto' THEN nullif(trim(m.wallet_address),'') IS NOT NULL AND nullif(trim(m.network),'') IS NOT NULL
   WHEN 'card' THEN nullif(trim(m.recipient_card),'') IS NOT NULL AND nullif(trim(m.recipient_name),'') IS NOT NULL
   WHEN 'bank_transfer' THEN nullif(trim(m.bank_details),'') IS NOT NULL ELSE false END $$;

CREATE OR REPLACE FUNCTION public.invest_payment_methods() RETURNS SETOF public.payment_methods LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
 SELECT * FROM public.payment_methods m WHERE public.invest_method_usable(m) ORDER BY sort $$;
REVOKE EXECUTE ON FUNCTION public.invest_payment_methods() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.invest_payment_methods() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.submit_invest_deposit(_id uuid, _method text, _amount numeric, _reference text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE r public.invest_requests; m public.payment_methods;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO r FROM public.invest_requests WHERE id=_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR r.status<>'new' OR r.payment_status NOT IN ('unpaid','awaiting') THEN RAISE EXCEPTION 'Request is not awaiting a deposit'; END IF;
 IF _amount IS NULL OR _amount<=0 OR _amount='NaN'::numeric OR _amount='Infinity'::numeric OR nullif(trim(_reference),'') IS NULL OR length(_reference)>200 THEN RAISE EXCEPTION 'Valid amount and reference required'; END IF;
 SELECT * INTO m FROM public.payment_methods WHERE id=_method;
 IF NOT FOUND OR NOT public.invest_method_usable(m) THEN RAISE EXCEPTION 'Manual investment payment method unavailable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.invest_plans WHERE id=r.plan_id AND active) THEN RAISE EXCEPTION 'Plan is disabled'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND kyc_status='approved' AND kyc_level>=m.min_kyc_level) THEN RAISE EXCEPTION 'Approved identity verification required'; END IF;
 UPDATE public.invest_requests SET payment_method_id=m.id, payment_status='awaiting', deposit_reference=trim(_reference), deposit_amount=_amount, deposit_submitted_at=now() WHERE id=r.id;
END $function$;