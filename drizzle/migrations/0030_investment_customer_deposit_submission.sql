ALTER TABLE public.invest_requests ADD COLUMN IF NOT EXISTS deposit_reference text, ADD COLUMN IF NOT EXISTS deposit_amount numeric, ADD COLUMN IF NOT EXISTS deposit_submitted_at timestamptz;
CREATE OR REPLACE FUNCTION public.submit_invest_deposit(_id uuid, _method text, _amount numeric, _reference text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.invest_requests; m public.payment_methods;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT * INTO r FROM public.invest_requests WHERE id=_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR r.status<>'new' OR r.payment_status NOT IN ('unpaid','awaiting') THEN RAISE EXCEPTION 'Request is not awaiting a deposit'; END IF;
 IF _amount IS NULL OR _amount<=0 OR _amount='NaN'::numeric OR _amount='Infinity'::numeric OR nullif(trim(_reference),'') IS NULL OR length(_reference)>200 THEN RAISE EXCEPTION 'Valid amount and reference required'; END IF;
 SELECT * INTO m FROM public.payment_methods WHERE id=_method AND enabled AND invest_enabled AND kind IN ('crypto','card');
 IF NOT FOUND THEN RAISE EXCEPTION 'Manual investment payment method unavailable'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.invest_plans WHERE id=r.plan_id AND active) THEN RAISE EXCEPTION 'Plan is disabled'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND kyc_status='approved' AND kyc_level>=m.min_kyc_level) THEN RAISE EXCEPTION 'Approved identity verification required'; END IF;
 UPDATE public.invest_requests SET payment_method_id=m.id, payment_status='awaiting', deposit_reference=trim(_reference), deposit_amount=_amount, deposit_submitted_at=now() WHERE id=r.id;
END $$;
REVOKE ALL ON FUNCTION public.submit_invest_deposit(uuid,text,numeric,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_invest_deposit(uuid,text,numeric,text) TO authenticated;
