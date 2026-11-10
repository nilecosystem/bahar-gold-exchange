CREATE TABLE public.commerce_settings (id integer PRIMARY KEY DEFAULT 1 CHECK(id=1), usd_only boolean NOT NULL DEFAULT false, currencies text[] NOT NULL DEFAULT ARRAY['USD','TOMAN'], whatsapp_url text NOT NULL DEFAULT 'https://wa.me/message/TCI5KAQ7V5RRM1', updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.commerce_settings TO anon;
GRANT SELECT,INSERT,UPDATE ON public.commerce_settings TO authenticated;
GRANT ALL ON public.commerce_settings TO service_role;
ALTER TABLE public.commerce_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON public.commerce_settings FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY admin_write ON public.commerce_settings FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE TABLE public.currency_quotes (symbol text PRIMARY KEY, units_per_usd numeric NOT NULL CHECK(units_per_usd>0), source text NOT NULL, quoted_at timestamptz NOT NULL);
GRANT SELECT ON public.currency_quotes TO anon,authenticated;
GRANT ALL ON public.currency_quotes TO service_role;
ALTER TABLE public.currency_quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON public.currency_quotes FOR SELECT TO anon,authenticated USING(true);
ALTER TABLE public.payment_methods ADD COLUMN IF NOT EXISTS recipient_card text, ADD COLUMN IF NOT EXISTS recipient_name text, ADD COLUMN IF NOT EXISTS invest_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.invest_requests ADD COLUMN IF NOT EXISTS payment_method_id text REFERENCES public.payment_methods(id), ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid', ADD COLUMN IF NOT EXISTS paid_amount numeric, ADD COLUMN IF NOT EXISTS paid_asset text, ADD COLUMN IF NOT EXISTS paid_network text, ADD COLUMN IF NOT EXISTS payment_reference text, ADD COLUMN IF NOT EXISTS execution_reference text, ADD COLUMN IF NOT EXISTS paid_at timestamptz;
CREATE TABLE public.commerce_audit (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor uuid, entity text NOT NULL, entity_id text NOT NULL, changes jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.commerce_audit TO authenticated;
GRANT ALL ON public.commerce_audit TO service_role;
ALTER TABLE public.commerce_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_read ON public.commerce_audit FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE OR REPLACE FUNCTION public.audit_commerce_changes() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.commerce_audit(actor,entity,entity_id,changes) VALUES(auth.uid(),TG_TABLE_NAME,coalesce(to_jsonb(NEW)->>'id',to_jsonb(OLD)->>'id'),jsonb_build_object('old',to_jsonb(OLD),'new',to_jsonb(NEW))); RETURN coalesce(NEW,OLD); END $$;
CREATE TRIGGER commerce_settings_audit AFTER INSERT OR UPDATE ON public.commerce_settings FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER payment_methods_audit AFTER INSERT OR UPDATE OR DELETE ON public.payment_methods FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE TRIGGER invest_requests_audit AFTER UPDATE ON public.invest_requests FOR EACH ROW EXECUTE FUNCTION public.audit_commerce_changes();
CREATE OR REPLACE FUNCTION public.guard_invest_payment() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF TG_OP='INSERT' AND NOT public.has_role(auth.uid(),'admin') THEN
 IF NEW.payment_status <> 'unpaid' OR NEW.paid_amount IS NOT NULL OR NEW.paid_asset IS NOT NULL OR NEW.paid_network IS NOT NULL OR NEW.payment_reference IS NOT NULL OR NEW.execution_reference IS NOT NULL OR NEW.paid_at IS NOT NULL OR NEW.payment_method_id IS NOT NULL THEN RAISE EXCEPTION 'Payment verification is administrator-only'; END IF;
END IF;
IF NEW.payment_status NOT IN ('unpaid','awaiting','verified','rejected') THEN RAISE EXCEPTION 'Invalid payment status'; END IF;
IF NEW.payment_method_id IS NOT NULL AND NEW.payment_status IN ('awaiting','verified') AND NOT EXISTS(SELECT 1 FROM public.payment_methods WHERE id=NEW.payment_method_id AND enabled AND invest_enabled) THEN RAISE EXCEPTION 'Investment payment method is disabled'; END IF;
IF NEW.payment_status='verified' AND (coalesce(NEW.paid_amount,0)<=0 OR nullif(trim(NEW.paid_asset),'') IS NULL OR nullif(trim(NEW.payment_reference),'') IS NULL OR NEW.payment_method_id IS NULL) THEN RAISE EXCEPTION 'Verified payment requires amount, asset, method and reference'; END IF;
IF NEW.payment_status='verified' AND EXISTS(SELECT 1 FROM public.payment_methods WHERE id=NEW.payment_method_id AND kind='crypto') AND nullif(trim(NEW.paid_network),'') IS NULL THEN RAISE EXCEPTION 'Crypto verification requires network'; END IF;
IF NEW.status='active' AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM NEW.status) THEN
 IF NEW.payment_status<>'verified' OR nullif(trim(NEW.execution_reference),'') IS NULL OR NOT EXISTS(SELECT 1 FROM public.invest_plans WHERE id=NEW.plan_id AND active) THEN RAISE EXCEPTION 'Activation requires verified payment, active plan and execution reference'; END IF;
END IF;
IF NEW.status='done' AND TG_OP='UPDATE' AND OLD.status NOT IN ('active','done') THEN RAISE EXCEPTION 'Only an active investment can be settled'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER invest_payment_guard BEFORE INSERT OR UPDATE ON public.invest_requests FOR EACH ROW EXECUTE FUNCTION public.guard_invest_payment();