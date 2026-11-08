CREATE TABLE public.rate_history (
  id bigserial PRIMARY KEY,
  usd_rate numeric NOT NULL,
  gold_usd_oz numeric,
  source text,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.rate_history TO anon, authenticated;
GRANT ALL ON public.rate_history TO service_role;
ALTER TABLE public.rate_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read" ON public.rate_history FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX rate_history_recorded_idx ON public.rate_history (recorded_at DESC);
CREATE OR REPLACE FUNCTION public.log_rate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.usd_rate IS DISTINCT FROM OLD.usd_rate OR NEW.gold_usd_oz IS DISTINCT FROM OLD.gold_usd_oz THEN
    INSERT INTO public.rate_history (usd_rate, gold_usd_oz, source) VALUES (NEW.usd_rate, NEW.gold_usd_oz, CASE WHEN NEW.price_mode = 'live' THEN coalesce(NEW.live_source,'live') ELSE 'manual' END);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER market_log_rate AFTER INSERT OR UPDATE ON public.market FOR EACH ROW EXECUTE FUNCTION public.log_rate();
INSERT INTO public.rate_history (usd_rate, gold_usd_oz, source, recorded_at) SELECT usd_rate, gold_usd_oz, coalesce(live_source, price_mode), updated_at FROM public.market;