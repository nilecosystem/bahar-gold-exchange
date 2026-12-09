CREATE OR REPLACE FUNCTION public.presale_submit_reference(_order uuid, _reference text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE o public.presale_orders; ref text := btrim(coalesce(_reference, ''));
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  SELECT * INTO o FROM public.presale_orders WHERE id = _order FOR UPDATE;
  IF NOT FOUND OR o.user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  IF o.status <> 'pending_payment' OR o.expires_at <= now() THEN RAISE EXCEPTION 'PRESALE_ORDER_CLOSED'; END IF;
  IF length(ref) NOT BETWEEN 4 AND 200 THEN RAISE EXCEPTION 'PRESALE_BAD_REFERENCE'; END IF;
  UPDATE public.presale_orders SET status = 'payment_submitted', verification_status = 'under_review', customer_reference = ref, customer_reference_at = now(), updated_at = now() WHERE id = _order;
END $function$;

CREATE OR REPLACE FUNCTION public.presale_cancel_order(_order uuid, _note text DEFAULT NULL::text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE o public.presale_orders; adm boolean;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  adm := public.has_role(auth.uid(),'admin');
  SELECT * INTO o FROM public.presale_orders WHERE id = _order FOR UPDATE;
  IF NOT FOUND OR (o.user_id IS DISTINCT FROM auth.uid() AND NOT adm) THEN RAISE EXCEPTION 'PRESALE_NOT_FOUND'; END IF;
  IF NOT (o.status = 'pending_payment' OR (adm AND o.status = 'payment_submitted')) THEN RAISE EXCEPTION 'PRESALE_ORDER_CLOSED'; END IF;
  UPDATE public.presale_orders SET status = 'cancelled', updated_at = now(), admin_note = CASE WHEN adm THEN nullif(btrim(coalesce(_note, '')), '') ELSE admin_note END WHERE id = _order;
END $function$;
REVOKE EXECUTE ON FUNCTION public.presale_submit_reference(uuid,text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.presale_cancel_order(uuid,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.presale_submit_reference(uuid,text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.presale_cancel_order(uuid,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.launch_ready()
 RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN NOT EXISTS (SELECT 1 FROM public.compliance_items WHERE required AND status <> 'approved');
END $function$;
REVOKE EXECUTE ON FUNCTION public.launch_ready() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.launch_ready() TO authenticated, service_role;

-- Administrator accounts cannot buy: they control prices, country rules and verification.
CREATE OR REPLACE FUNCTION public.block_admin_purchase()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_TABLE_NAME = 'presale_orders' AND NEW.sandbox THEN RETURN NEW; END IF;
  IF auth.uid() IS NOT NULL AND public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'admin_accounts_cannot_purchase'; END IF;
  RETURN NEW;
END $function$;
CREATE TRIGGER block_admin_purchase BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.block_admin_purchase();
CREATE TRIGGER block_admin_purchase BEFORE INSERT ON public.crypto_orders FOR EACH ROW EXECUTE FUNCTION public.block_admin_purchase();
CREATE TRIGGER block_admin_purchase BEFORE INSERT ON public.crypto_sells FOR EACH ROW EXECUTE FUNCTION public.block_admin_purchase();
CREATE TRIGGER block_admin_purchase BEFORE INSERT ON public.invest_requests FOR EACH ROW EXECUTE FUNCTION public.block_admin_purchase();
CREATE TRIGGER block_admin_purchase BEFORE INSERT ON public.presale_orders FOR EACH ROW EXECUTE FUNCTION public.block_admin_purchase();

-- Nobody settles their own money: verification must come from another person or the provider (auth.uid() is NULL there).
CREATE OR REPLACE FUNCTION public.block_self_settlement()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE settled boolean := false;
BEGIN
  IF auth.uid() IS NULL OR NEW.user_id IS DISTINCT FROM auth.uid() THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'payments' THEN settled := NEW.status::text = 'completed' AND OLD.status::text <> 'completed';
  ELSIF TG_TABLE_NAME = 'orders' THEN settled := NEW.status::text IN ('paid','ready','handed_over') AND NEW.status IS DISTINCT FROM OLD.status;
  ELSIF TG_TABLE_NAME = 'crypto_orders' THEN settled := NEW.status IN ('paid','sent') AND NEW.status IS DISTINCT FROM OLD.status;
  ELSIF TG_TABLE_NAME = 'crypto_sells' THEN settled := NEW.status IN ('verified','paid') AND NEW.status IS DISTINCT FROM OLD.status;
  ELSIF TG_TABLE_NAME = 'invest_requests' THEN settled := (NEW.payment_status = 'verified' AND OLD.payment_status <> 'verified') OR NEW.execution_reference IS DISTINCT FROM OLD.execution_reference;
  END IF;
  IF settled THEN RAISE EXCEPTION 'self_verification_forbidden'; END IF;
  RETURN NEW;
END $function$;
CREATE TRIGGER block_self_settlement BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.block_self_settlement();
CREATE TRIGGER block_self_settlement BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.block_self_settlement();
CREATE TRIGGER block_self_settlement BEFORE UPDATE ON public.crypto_orders FOR EACH ROW EXECUTE FUNCTION public.block_self_settlement();
CREATE TRIGGER block_self_settlement BEFORE UPDATE ON public.crypto_sells FOR EACH ROW EXECUTE FUNCTION public.block_self_settlement();
CREATE TRIGGER block_self_settlement BEFORE UPDATE ON public.invest_requests FOR EACH ROW EXECUTE FUNCTION public.block_self_settlement();

-- Fulfillment states require a recorded payment.
CREATE OR REPLACE FUNCTION public.orders_fulfillment_requires_payment()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status::text IN ('ready','handed_over') AND NEW.status IS DISTINCT FROM OLD.status AND NEW.paid_at IS NULL THEN
    RAISE EXCEPTION 'order_not_paid';
  END IF;
  RETURN NEW;
END $function$;
CREATE TRIGGER orders_fulfillment_requires_payment BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.orders_fulfillment_requires_payment();