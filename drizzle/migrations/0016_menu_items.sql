CREATE TABLE public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location text NOT NULL DEFAULT 'header' CHECK (location IN ('header','footer')),
  label_fa text NOT NULL,
  label_en text NOT NULL,
  href text NOT NULL,
  sort integer NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.menu_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_items TO authenticated;
GRANT ALL ON public.menu_items TO service_role;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read" ON public.menu_items FOR SELECT TO anon, authenticated USING (visible OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin insert" ON public.menu_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update" ON public.menu_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete" ON public.menu_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.menu_items (location,label_fa,label_en,href,sort) VALUES
 ('header','قیمت‌ها','Prices','/',1),('header','طلا و سکه','Gold & coins','/gold',2),('header','فروشگاه','Shop','/shop',3),
 ('header','نرخ دلار','USD rate','/rates',4),('header','قوانین','Rules','/rules',5),('header','دستیار سکه','Coin assistant','/assistant',6),
 ('footer','فروشگاه','Shop','/shop',1),('footer','طلا و سکه','Gold & coins','/gold',2),('footer','نرخ دلار','USD rate','/rates',3),('footer','قوانین','Rules','/rules',4);