CREATE OR REPLACE FUNCTION public.orders_payment_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'paid' AND OLD.status = 'pending_payment'
     AND coalesce(auth.role(), '') <> 'service_role'
     AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = NEW.id AND p.status = 'completed') THEN
    RAISE EXCEPTION 'payment_not_verified';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS orders_payment_guard ON public.orders;
CREATE TRIGGER orders_payment_guard BEFORE UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.orders_payment_guard();

CREATE OR REPLACE FUNCTION public.orders_cancel_open_payments() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rec record;
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    FOR rec IN SELECT id FROM payments WHERE order_id = NEW.id AND status IN ('created','pending','awaiting_payment','processing') LOOP
      PERFORM _payment_set_status(rec.id, 'cancelled', 'system', 'order_cancelled', auth.uid(), '{}'::jsonb, 'order_cancelled');
    END LOOP;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS orders_cancel_open_payments ON public.orders;
CREATE TRIGGER orders_cancel_open_payments AFTER UPDATE OF status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.orders_cancel_open_payments();