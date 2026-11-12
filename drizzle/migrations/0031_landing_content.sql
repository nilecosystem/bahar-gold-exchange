CREATE TABLE public.landing_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  token_image_url text,
  youtube_url text,
  presale_open boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.landing_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.landing_settings TO authenticated;
GRANT ALL ON public.landing_settings TO service_role;
ALTER TABLE public.landing_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read" ON public.landing_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert" ON public.landing_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update" ON public.landing_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.landing_settings (id, youtube_url) VALUES (1, 'https://youtube.com/@nilecosystem');

CREATE TABLE public.landing_sections (
  page text NOT NULL,
  key text NOT NULL,
  sort int NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true,
  PRIMARY KEY (page, key)
);
GRANT SELECT ON public.landing_sections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.landing_sections TO authenticated;
GRANT ALL ON public.landing_sections TO service_role;
ALTER TABLE public.landing_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read" ON public.landing_sections FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert" ON public.landing_sections FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update" ON public.landing_sections FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete" ON public.landing_sections FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.landing_sections (page, key, sort) VALUES
 ('home','hero',1),('home','token',2),('home','docs',3),('home','market',4),('home','plans',5),('home','staking',6),('home','store',7),('home','news',8),('home','cta',9),
 ('presale','hero',1),('presale','token',2),('presale','info',3),('presale','distribution',4),('presale','roadmap',5),('presale','faq',6),('presale','referral',7),('presale','promo',8),('presale','levels',9),('presale','terms',10);

CREATE TABLE public.landing_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section text NOT NULL,
  sort int NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true,
  title_fa text NOT NULL DEFAULT '',
  title_en text NOT NULL DEFAULT '',
  body_fa text,
  body_en text,
  value_fa text,
  value_en text,
  status text,
  href text,
  image_url text,
  icon text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.landing_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.landing_items TO authenticated;
GRANT ALL ON public.landing_items TO service_role;
ALTER TABLE public.landing_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read visible" ON public.landing_items FOR SELECT TO anon, authenticated USING (visible OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin insert" ON public.landing_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update" ON public.landing_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete" ON public.landing_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX landing_items_section_idx ON public.landing_items (section, sort);

INSERT INTO public.landing_items (section, sort, icon, title_en, title_fa, body_en, body_fa) VALUES
 ('hero_highlight',1,'zap','Utility Token','توکن کاربردی','Powering the ecosystem','نیروی محرک اکوسیستم'),
 ('hero_highlight',2,'shield','Secure & Transparent','امن و شفاف','Built for trust','ساخته‌شده برای اعتماد'),
 ('hero_highlight',3,'globe','A Growing Ecosystem','اکوسیستمی رو به رشد','More than an exchange','فراتر از یک صرافی'),
 ('hero_highlight',4,'chart','Long-Term Vision','چشم‌انداز بلندمدت','Building a better future','ساختن آینده‌ای بهتر');

INSERT INTO public.landing_items (section, sort, icon, title_en, title_fa, value_en, value_fa) VALUES
 ('token_fact',1,'tag','Token name','نام توکن','NILE Token','NILE Token'),
 ('token_fact',2,'dollar','Symbol','نماد','NILE','NILE'),
 ('token_fact',3,'layers','Maximum supply','حداکثر عرضه','10,000,000,000 NILE','۱۰٬۰۰۰٬۰۰۰٬۰۰۰ NILE'),
 ('token_fact',4,'alert','Contract status','وضعیت قرارداد','Not Deployed','منتشر نشده'),
 ('token_fact',5,'box','Network','شبکه','Not Configured','تعیین نشده'),
 ('token_fact',6,'rocket','Presale status','وضعیت پیش‌فروش','Coming Soon','به‌زودی');

INSERT INTO public.landing_items (section, sort, title_en, title_fa) VALUES
 ('token_point',1,'One token designed for the whole ecosystem: marketplace, crypto services and community programs.','یک توکن برای کل اکوسیستم: فروشگاه، خدمات کریپتو و برنامه‌های جامعه.'),
 ('token_point',2,'Transparency first: no price, date or contract address is published before approval.','شفافیت پیش از عرضه: هیچ قیمت، تاریخ یا آدرس قراردادی پیش از تأیید منتشر نمی‌شود.'),
 ('token_point',3,'The presale opens only after the required licences are obtained.','پیش‌فروش فقط پس از دریافت مجوزهای لازم باز می‌شود.');

INSERT INTO public.landing_items (section, sort, icon, status, href, title_en, title_fa, body_en, body_fa) VALUES
 ('doc',1,'map','pending','/ecosystem/roadmap','NILE Platform Roadmap','نقشه راه پلتفرم نایل','How the marketplace, crypto and investment services evolve.','مسیر توسعه فروشگاه، خدمات کریپتو و سرمایه‌گذاری.'),
 ('doc',2,'map','pending','/presale','NILE Token Roadmap','نقشه راه توکن نایل','Licensing, smart contract and presale stages.','مراحل مجوز، قرارداد هوشمند و پیش‌فروش.'),
 ('doc',3,'file','pending','/ecosystem/documents','Platform Whitepaper','وایت‌پیپر پلتفرم','Architecture, services and operating model of the ecosystem.','معماری، خدمات و مدل عملیاتی اکوسیستم.'),
 ('doc',4,'file','pending','/ecosystem/documents','Token Whitepaper','وایت‌پیپر توکن','Token utility, offer terms and risk disclosure.','کاربرد توکن، شرایط عرضه و افشای ریسک.');

INSERT INTO public.landing_items (section, sort, href, title_en, title_fa, body_en, body_fa) VALUES
 ('media',1,'https://youtube.com/@nilecosystem','NILE Ecosystem on YouTube','نایل اکوسیستم در یوتیوب','Official videos, guides and announcements.','ویدیوهای رسمی، آموزش‌ها و اطلاعیه‌ها.');

INSERT INTO public.landing_items (section, sort, title_en, title_fa, value_en, value_fa) VALUES
 ('presale_phase',1,'Phase 1','فاز ۱','To Be Announced','اعلام خواهد شد'),
 ('presale_phase',2,'Phase 2','فاز ۲','To Be Announced','اعلام خواهد شد'),
 ('presale_phase',3,'Phase 3','فاز ۳','To Be Announced','اعلام خواهد شد');

INSERT INTO public.landing_items (section, sort, status, title_en, title_fa, body_en, body_fa) VALUES
 ('roadmap',1,'live','Ecosystem foundation','پایه اکوسیستم','Marketplace, live crypto market and investment requests on NileEcosystem.com.','فروشگاه، بازار زنده کریپتو و ثبت درخواست سرمایه‌گذاری روی NileEcosystem.com.'),
 ('roadmap',2,'progress','Licensing & documentation','مجوز و مستندات','Licences, whitepaper and token terms.','دریافت مجوزها، تهیه وایت‌پیپر و شرایط توکن.'),
 ('roadmap',3,'tba','Smart contract','قرارداد هوشمند','Contract development and independent audit before deployment.','توسعه قرارداد و ممیزی مستقل پیش از انتشار.'),
 ('roadmap',4,'tba','Presale','پیش‌فروش','Opens after approvals; phases will be announced.','پس از تأییدها باز می‌شود؛ فازها اعلام خواهند شد.'),
 ('roadmap',5,'tba','Ecosystem utility','کاربرد در اکوسیستم','Using NILE across platform services.','استفاده از NILE در خدمات پلتفرم.');

INSERT INTO public.landing_items (section, sort, title_en, title_fa, body_en, body_fa) VALUES
 ('faq',1,'Can I buy NILE now?','آیا الان می‌توانم NILE بخرم؟','No. The presale is not open and no payments are accepted.','خیر. پیش‌فروش باز نیست و هیچ پرداختی پذیرفته نمی‌شود.'),
 ('faq',2,'What is the contract address?','آدرس قرارداد توکن چیست؟','No contract has been deployed yet. Any address shared elsewhere is not official.','هنوز قراردادی منتشر نشده است. هر آدرسی که جای دیگری منتشر شود رسمی نیست.'),
 ('faq',3,'What is the token price?','قیمت توکن چقدر است؟','No price has been set. It will be published in the official presale terms.','قیمتی تعیین نشده است و در شرایط رسمی پیش‌فروش اعلام می‌شود.'),
 ('faq',4,'How will I know when the presale opens?','از کجا بفهمم پیش‌فروش باز شده است؟','Create an account; announcements will appear on this page and on the official channels.','حساب کاربری بسازید؛ اطلاعیه‌ها در همین صفحه و کانال‌های رسمی منتشر می‌شوند.');

INSERT INTO public.landing_items (section, sort, title_en, title_fa) VALUES
 ('referral',1,'A unique referral link and code for every registered account','لینک و کد دعوت اختصاصی برای هر حساب ثبت‌نام‌شده'),
 ('referral',2,'A referral counts only after the invited person verifies their account','دعوت فقط پس از تأیید حساب فرد دعوت‌شده ثبت می‌شود'),
 ('referral',3,'Points for genuine, eligible referrals — never based on deposit or investment amounts','امتیاز برای دعوت‌های واقعی و واجد شرایط — هرگز بر اساس مبلغ واریز یا سرمایه‌گذاری'),
 ('referral',4,'Referral history and reward status in your account','تاریخچه دعوت‌ها و وضعیت پاداش در حساب شما'),
 ('referral',5,'Duplicate accounts and fraud are detected and excluded','حساب‌های تکراری و تقلب شناسایی و حذف می‌شوند'),
 ('promo',1,'Social posts, educational content, videos, graphics and articles','پست شبکه‌های اجتماعی، محتوای آموزشی، ویدیو، گرافیک و مقاله'),
 ('promo',2,'Submit the link to your published content as proof','لینک محتوای منتشرشده را به‌عنوان مدرک ثبت کنید'),
 ('promo',3,'Each submission is reviewed: Pending, Approved or Rejected','هر مورد بررسی می‌شود: در انتظار، تأیید یا رد'),
 ('promo',4,'See your reward history and level progress','تاریخچه پاداش و پیشرفت سطح خود را ببینید'),
 ('level',1,'Bronze','برنزی'),('level',2,'Silver','نقره‌ای'),('level',3,'Gold','طلایی'),('level',4,'Platinum','پلاتینیوم'),('level',5,'Diamond','الماس'),
 ('term',1,'Points are non-cash and cannot be exchanged for money or tokens until an official reward policy is approved and published.','امتیازها غیرنقدی هستند و تا تصویب و انتشار سیاست رسمی پاداش، قابل تبدیل به پول یا توکن نیستند.'),
 ('term',2,'One account per person; fake, duplicate or self-referrals are removed.','هر نفر فقط یک حساب؛ دعوت جعلی، تکراری یا از خود حذف می‌شود.'),
 ('term',3,'No spam, bought engagement or misleading financial claims (such as guaranteed returns).','اسپم، تعامل جعلی خریداری‌شده و ادعای مالی گمراه‌کننده (مثل سود تضمینی) ممنوع است.'),
 ('term',4,'Content must state that NILE is not yet available for purchase.','محتوا باید بگوید NILE هنوز قابل خرید نیست.'),
 ('term',5,'NILE may change or end the program; points have no guaranteed value.','نایل می‌تواند برنامه را تغییر دهد یا متوقف کند؛ امتیازها ارزش تضمین‌شده ندارند.');