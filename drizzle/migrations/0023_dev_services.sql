CREATE TABLE public.dev_services (
  id text PRIMARY KEY,
  kind text NOT NULL DEFAULT 'token',
  name_fa text NOT NULL, name_en text NOT NULL,
  description_fa text, description_en text,
  price_from_usd numeric,
  eta_days text,
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.dev_services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.dev_services TO authenticated;
GRANT ALL ON public.dev_services TO service_role;
ALTER TABLE public.dev_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active" ON public.dev_services FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin insert" ON public.dev_services FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin update" ON public.dev_services FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin delete" ON public.dev_services FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.dev_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  service_id text NOT NULL REFERENCES public.dev_services(id),
  details text NOT NULL CHECK (length(details) BETWEEN 10 AND 4000),
  network text,
  budget_usd numeric,
  contact text NOT NULL CHECK (length(contact) BETWEEN 5 AND 200),
  status text NOT NULL DEFAULT 'new',
  quote_usd numeric,
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.dev_requests TO authenticated;
GRANT ALL ON public.dev_requests TO service_role;
ALTER TABLE public.dev_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own or admin read" ON public.dev_requests FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "insert own" ON public.dev_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status = 'new' AND quote_usd IS NULL AND admin_note IS NULL);
CREATE POLICY "admin update" ON public.dev_requests FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'));

INSERT INTO public.dev_services (id, kind, name_fa, name_en, description_fa, description_en, price_from_usd, eta_days, sort) VALUES
('token-basic','token','ساخت توکن استاندارد (ERC-20 / BEP-20 / TRC-20)','Standard token (ERC-20 / BEP-20 / TRC-20)','قرارداد هوشمند، دیپلوی روی شبکه، تأیید کد در اکسپلورر','Smart contract, deployment and explorer verification',300,'3-7',1),
('token-advanced','token','توکن پیشرفته (مالیات، استیکینگ، وستینگ)','Advanced token (tax, staking, vesting)','امکانات سفارشی و تست کامل قرارداد','Custom features with full contract testing',1200,'10-20',2),
('nft','token','کالکشن NFT و صفحه مینت','NFT collection & mint page','قرارداد ERC-721/1155 و سایت مینت','ERC-721/1155 contract and mint site',1500,'14-25',3),
('platform-exchange','platform','پلتفرم صرافی / تبادل','Exchange / swap platform','پنل کاربری، کیف پول، اتصال به نقدینگی','User panel, wallets, liquidity integration',8000,'45-90',4),
('platform-wallet','platform','اپ کیف پول','Wallet app','کیف پول وب و موبایل چندشبکه‌ای','Multi-chain web & mobile wallet',5000,'30-60',5),
('software-bot','software','ربات ترید / نرم‌افزار سفارشی','Trading bot / custom software','ربات معاملاتی یا ابزار تحلیل اختصاصی','Trading bot or custom analysis tool',1000,'14-30',6);