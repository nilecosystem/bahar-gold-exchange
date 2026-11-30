CREATE OR REPLACE FUNCTION public.payment_methods_sync_scopes()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.invest_enabled IS DISTINCT FROM OLD.invest_enabled AND NEW.scopes IS NOT DISTINCT FROM OLD.scopes THEN
    IF NEW.invest_enabled THEN
      IF NOT ('invest' = ANY(NEW.scopes)) THEN NEW.scopes := array_append(NEW.scopes, 'invest'); END IF;
    ELSE
      NEW.scopes := array_remove(NEW.scopes, 'invest');
    END IF;
    RETURN NEW;
  END IF;
  NEW.invest_enabled := NEW.enabled AND 'invest' = ANY(NEW.scopes);
  RETURN NEW;
END $$;