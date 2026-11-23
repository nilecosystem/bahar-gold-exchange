CREATE TABLE public.gift_card_regions (
  code text PRIMARY KEY CHECK (code ~ '^[A-Z]{2,6}$'),
  name_fa text NOT NULL CHECK (length(trim(name_fa)) > 0),
  name_en text NOT NULL CHECK (length(trim(name_en)) > 0),
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.gift_card_regions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gift_card_regions TO authenticated;
GRANT ALL ON public.gift_card_regions TO service_role;
ALTER TABLE public.gift_card_regions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads active regions" ON public.gift_card_regions FOR SELECT TO anon, authenticated
  USING (active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins insert regions" ON public.gift_card_regions FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update regions" ON public.gift_card_regions FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete regions" ON public.gift_card_regions FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.gift_card_regions (code, name_fa, name_en, sort) VALUES
  ('US','آمریکا','United States',1),('GB','انگلستان','United Kingdom',2),('EU','اتحادیه اروپا (یورو)','European Union (Euro)',3),
  ('DE','آلمان','Germany',4),('FR','فرانسه','France',5),('IT','ایتالیا','Italy',6),('ES','اسپانیا','Spain',7),('NL','هلند','Netherlands',8),
  ('CA','کانادا','Canada',9),('AU','استرالیا','Australia',10),('NZ','نیوزیلند','New Zealand',11),('AE','امارات','United Arab Emirates',12),
  ('SA','عربستان سعودی','Saudi Arabia',13),('QA','قطر','Qatar',14),('KW','کویت','Kuwait',15),('OM','عمان','Oman',16),('BH','بحرین','Bahrain',17),
  ('TR','ترکیه','Türkiye',18),('IN','هند','India',19),('JP','ژاپن','Japan',20),('KR','کره جنوبی','South Korea',21),('HK','هنگ‌کنگ','Hong Kong',22),
  ('SG','سنگاپور','Singapore',23),('BR','برزیل','Brazil',24),('MX','مکزیک','Mexico',25),('GLOBAL','جهانی (بدون محدودیت ریجن)','Global (region-free)',26)
ON CONFLICT (code) DO NOTHING;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS requires_region boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS redeem_guide text;
UPDATE public.products SET redeem_guide = CASE
  WHEN sku ~ '^(gc-)?apple-' THEN 'redeem-apple'
  WHEN sku ~ '^(gc-google|googleplay)-' THEN 'redeem-google-play'
  WHEN sku LIKE 'psn-%' THEN 'redeem-playstation'
  WHEN sku LIKE 'xbox-%' THEN 'redeem-xbox'
  WHEN sku LIKE 'steam-%' THEN 'redeem-steam'
  WHEN sku LIKE 'netflix-%' THEN 'redeem-netflix'
  WHEN sku LIKE 'spotify-%' THEN 'redeem-spotify'
  WHEN sku LIKE 'amazon-%' THEN 'redeem-amazon'
  WHEN sku LIKE 'razer-%' THEN 'redeem-razer-gold'
  WHEN sku LIKE 'uber-%' THEN 'redeem-uber'
  WHEN sku ~ '^(gc-)?visa-' THEN 'redeem-visa-prepaid'
END WHERE redeem_guide IS NULL;
UPDATE public.products SET requires_region = true WHERE redeem_guide IS NOT NULL;
ALTER TABLE public.products ADD CONSTRAINT products_redeem_guide_format CHECK (redeem_guide IS NULL OR redeem_guide ~ '^redeem-[a-z0-9-]{2,30}$');

ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS region text;

DROP FUNCTION IF EXISTS public.place_order(text, integer, text, text, text, text, text, text, text, boolean);
CREATE FUNCTION public.place_order(_sku text, _qty integer, _payment text, _region text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare uid uuid := auth.uid(); price numeric; st int; open boolean; maxq int; oid uuid; lvl int; need int; needs_region boolean; reg text;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select case when kyc_status='approved' then greatest(kyc_level,1) else 0 end into lvl from profiles where id = uid;
  if coalesce(lvl,0) < 1 then raise exception 'kyc_required'; end if;
  select cp.buy_price, cp.sales_open, cp.max_per_order into price, open, maxq from current_prices() cp where cp.sku = _sku;
  if price is null then raise exception 'unknown_product'; end if;
  if _qty < 1 or _qty > maxq then raise exception 'invalid_qty'; end if;
  if not open then raise exception 'sales_closed'; end if;
  select min_kyc_level into need from payment_methods where id = _payment and enabled;
  if need is null then raise exception 'payment_unavailable'; end if;
  if lvl < need then raise exception 'kyc_level_low'; end if;
  select requires_region into needs_region from products where sku = _sku;
  if needs_region then
    select code into reg from gift_card_regions where code = upper(trim(coalesce(_region,''))) and active;
    if reg is null then raise exception 'invalid_region'; end if;
  end if;
  update products set stock = stock - _qty where sku = _sku and stock >= _qty returning stock into st;
  if st is null then raise exception 'out_of_stock'; end if;
  insert into orders (user_id, sku, qty, unit_price, total, branch, pickup_code, delivery_method, payment_method, region)
  values (uid, _sku, _qty, price, price*_qty, 'digital', lpad((floor(random()*1000000))::int::text, 6, '0'), 'digital', _payment, reg)
  returning id into oid;
  return oid;
end $$;
REVOKE EXECUTE ON FUNCTION public.place_order(text, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(text, integer, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_digital_delivered(_order uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'forbidden'; end if;
  update orders set status = 'handed_over', handed_over_at = now()
  where id = _order and delivery_method = 'digital' and status in ('paid','ready');
  return found;
end $$;
REVOKE EXECUTE ON FUNCTION public.mark_digital_delivered(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_digital_delivered(uuid) TO authenticated;