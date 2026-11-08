INSERT INTO public.products (sku, name_fa, name_en, weight_g, fineness, premium, stock, active, category_id, price_usd, validity, delivery_method, description_fa, description_en)
SELECT v.sku, v.fa, v.en, 0, 0, 0, 0, true,
  (SELECT id FROM public.categories WHERE storefront_group='software' ORDER BY sort NULLS LAST LIMIT 1),
  v.usd, v.val, 'own_account',
  'قیمت مرجع از صفحه رسمی ارائه‌دهنده؛ فعال‌سازی روی حساب خود مشتری توسط تأمین‌کننده مجاز. تا تأمین رسمی، موجودی صفر است.',
  'Reference price from the provider''s official page; activated on the customer''s own account by an authorized supplier. Stock is zero until official supply.'
FROM (VALUES
 ('midjourney-basic','میدجرنی Basic (ماهانه)','Midjourney Basic (monthly)',10,'1m'),
 ('midjourney-standard','میدجرنی Standard (ماهانه)','Midjourney Standard (monthly)',30,'1m'),
 ('midjourney-pro','میدجرنی Pro (ماهانه)','Midjourney Pro (monthly)',60,'1m'),
 ('midjourney-mega','میدجرنی Mega (ماهانه)','Midjourney Mega (monthly)',120,'1m'),
 ('canva-pro-1y','کانوا Pro (سالانه)','Canva Pro (yearly)',144,'1y'),
 ('adobe-cc-pro','ادوبی Creative Cloud Pro (ماهانه، تعهد سالانه)','Adobe Creative Cloud Pro (monthly, annual commitment)',69.99,'1m'),
 ('adobe-single-app','ادوبی Single App (ماهانه، تعهد سالانه)','Adobe Single App (monthly, annual commitment)',22.99,'1m'),
 ('figma-pro-full','فیگما Professional Full Seat (ماهانه)','Figma Professional Full Seat (monthly)',16,'1m'),
 ('figma-dev-seat','فیگما Dev Seat (ماهانه)','Figma Dev Seat (monthly)',12,'1m'),
 ('figma-collab-seat','فیگما Collab Seat (ماهانه)','Figma Collab Seat (monthly)',3,'1m'),
 ('elevenlabs-starter','ElevenLabs Starter (ماهانه)','ElevenLabs Starter (monthly)',6,'1m'),
 ('elevenlabs-creator','ElevenLabs Creator (ماهانه)','ElevenLabs Creator (monthly)',22,'1m'),
 ('elevenlabs-pro','ElevenLabs Pro (ماهانه)','ElevenLabs Pro (monthly)',99,'1m'),
 ('elevenlabs-scale','ElevenLabs Scale (ماهانه)','ElevenLabs Scale (monthly)',299,'1m'),
 ('elevenlabs-business','ElevenLabs Business (ماهانه)','ElevenLabs Business (monthly)',990,'1m'),
 ('copilot-pro','GitHub Copilot Pro (ماهانه)','GitHub Copilot Pro (monthly)',10,'1m'),
 ('copilot-pro-plus','GitHub Copilot Pro+ (ماهانه)','GitHub Copilot Pro+ (monthly)',39,'1m'),
 ('copilot-max','GitHub Copilot Max (ماهانه)','GitHub Copilot Max (monthly)',100,'1m'),
 ('copilot-business','GitHub Copilot Business (ماهانه، هر کاربر)','GitHub Copilot Business (monthly, per user)',19,'1m'),
 ('copilot-enterprise','GitHub Copilot Enterprise (ماهانه، هر کاربر)','GitHub Copilot Enterprise (monthly, per user)',39,'1m'),
 ('cursor-plus','Cursor Plus (ماهانه)','Cursor Plus (monthly)',8,'1m')
) AS v(sku, fa, en, usd, val)
ON CONFLICT (sku) DO NOTHING;