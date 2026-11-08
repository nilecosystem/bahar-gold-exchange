CREATE TABLE public.invest_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'staking' CHECK (kind IN ('staking','farming','lp_v3','lp_v2')),
  asset text NOT NULL,
  name_fa text NOT NULL,
  name_en text NOT NULL,
  apy_pct numeric,
  lock_days integer NOT NULL DEFAULT 0,
  min_amount numeric,
  platform text,
  note_fa text,
  note_en text,
  active boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.invest_plans TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.invest_plans TO authenticated;
GRANT ALL ON public.invest_plans TO service_role;
ALTER TABLE public.invest_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active" ON public.invest_plans FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin insert" ON public.invest_plans FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.invest_plans FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete" ON public.invest_plans FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.invest_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  plan_id uuid NOT NULL REFERENCES public.invest_plans(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  contact text,
  status text NOT NULL DEFAULT 'new',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.invest_requests TO authenticated;
GRANT ALL ON public.invest_requests TO service_role;
ALTER TABLE public.invest_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.invest_requests FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "insert own" ON public.invest_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status = 'new' AND admin_note IS NULL AND EXISTS (SELECT 1 FROM public.invest_plans p WHERE p.id = plan_id AND p.active));
CREATE POLICY "admin update" ON public.invest_requests FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));