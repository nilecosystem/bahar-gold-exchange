INSERT INTO public.categories (name_fa, name_en, description_fa, description_en, storefront_group, sort)
SELECT v.fa, v.en, v.dfa, v.den, 'software', v.s FROM (VALUES
 ('خدمات میزبانی و دامنه','Hosting & domains','دامنه، هاست اشتراکی، VPS، سرور ابری، SSL و نگهداری وب‌سایت. در انتظار تأمین‌کننده مجاز.','Domains, shared hosting, VPS, cloud servers, SSL and website maintenance. Pending an authorized supplier.',40),
 ('محصولات آماده دیجیتال','Ready-made digital products','قالب سایت و وردپرس، UI Kit، فونت، آیکون، فایل گرافیکی، رزومه و قالب ارائه با مجوز استفاده.','Website/WordPress themes, UI kits, fonts, icons, graphics, résumé and presentation templates with a usage licence.',41),
 ('آموزش و منابع دیجیتال','Education & digital resources','دوره آموزشی، کتاب الکترونیکی، آموزش برنامه‌نویسی، طراحی، هوش مصنوعی و کسب‌وکار.','Courses, e-books, programming, design, AI and business learning.',42),
 ('خدمات ارتباطی و eSIM','Telecom & eSIM','eSIM کشورهای مختلف، سیم‌کارت فیزیکی، بسته اینترنت و شماره مجازی فقط به‌صورت قانونی و مجاز.','eSIMs for many countries, physical SIMs, data packs and lawful, authorized virtual numbers only.',43),
 ('ابزارهای Web3','Web3 tools','ابزار توسعه قرارداد هوشمند، API بلاکچین، مانیتورینگ و ابزار توسعه‌دهندگان.','Smart-contract dev tools, blockchain APIs, monitoring and developer tooling.',44)
) AS v(fa,en,dfa,den,s)
WHERE NOT EXISTS (SELECT 1 FROM public.categories c WHERE c.name_en = v.en);