ALTER TABLE public.payment_methods ADD COLUMN IF NOT EXISTS coming_soon boolean NOT NULL DEFAULT false;
ALTER TABLE public.payment_methods ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE public.payment_methods ADD COLUMN IF NOT EXISTS requires_license boolean NOT NULL DEFAULT false;

-- Customers may see only the names of upcoming (disabled) methods, never their wallet/card details.
CREATE OR REPLACE FUNCTION public.upcoming_payment_methods()
RETURNS TABLE(id text, name_fa text, name_en text, kind text, currency text, requires_license boolean, sort integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id, name_fa, name_en, kind, currency, requires_license, sort
  FROM public.payment_methods WHERE NOT enabled AND coming_soon ORDER BY sort
$$;
GRANT EXECUTE ON FUNCTION public.upcoming_payment_methods() TO anon, authenticated;

UPDATE public.payment_methods SET coming_soon = true, requires_license = true WHERE id IN ('gateway','usd_transfer');
UPDATE public.payment_methods SET coming_soon = true WHERE id = 'card_transfer';

INSERT INTO public.payment_methods (id, kind, provider, currency, name_fa, name_en, instructions_fa, instructions_en, enabled, coming_soon, requires_license, min_kyc_level, sort, asset, network, wallet_address) VALUES
 -- Iranian rial gateways (Shaparak merchant licence / eNamad required)
 ('irr-zarinpal','gateway','zarinpal','IRR','درگاه زرین‌پال (شتاب)','Zarinpal (Shetab cards)',null,null,false,true,true,1,30,null,null,null),
 ('irr-zibal','gateway','zibal','IRR','درگاه زیبال','Zibal gateway','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,31,null,null,null),
 ('irr-idpay','gateway','idpay','IRR','درگاه آیدی‌پی','IDPay gateway','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,32,null,null,null),
 ('irr-payir','gateway','payir','IRR','درگاه Pay.ir','Pay.ir gateway','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,33,null,null,null),
 ('irr-nextpay','gateway','nextpay','IRR','درگاه نکست‌پی','NextPay gateway','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,34,null,null,null),
 ('irr-mellat','gateway','behpardakht','IRR','به‌پرداخت ملت','Behpardakht Mellat','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,35,null,null,null),
 ('irr-saman','gateway','sep','IRR','سامان کیش (SEP)','Saman Electronic Payment (SEP)','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,36,null,null,null),
 ('irr-sadad','gateway','sadad','IRR','سداد (بانک ملی)','Sadad (Bank Melli)','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,37,null,null,null),
 ('irr-parsian','gateway','pec','IRR','تجارت الکترونیک پارسیان','Parsian (PEC)','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,38,null,null,null),
 ('irr-irankish','gateway','irankish','IRR','ایران کیش','Iran Kish','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,39,null,null,null),
 ('irr-asanpardakht','gateway','asanpardakht','IRR','آسان پرداخت','Asan Pardakht','پس از فعال‌سازی، لینک پرداخت توسط پشتیبانی ارسال می‌شود.','After activation, a payment link is sent by support.',false,true,true,1,40,null,null,null),
 -- International (merchant account required)
 ('intl-stripe','gateway','stripe','USD','ویزا و مسترکارت (Stripe)','Visa & Mastercard (Stripe)','پس از فعال‌سازی، لینک پرداخت امن ارسال می‌شود.','After activation, a secure payment link is sent.',false,true,true,2,50,null,null,null),
 ('intl-applepay','gateway','stripe','USD','Apple Pay و Google Pay','Apple Pay & Google Pay','پس از فعال‌سازی، لینک پرداخت امن ارسال می‌شود.','After activation, a secure payment link is sent.',false,true,true,2,51,null,null,null),
 ('intl-paypal','gateway','paypal','USD','پی‌پال','PayPal','پس از فعال‌سازی، صورت‌حساب PayPal ارسال می‌شود.','After activation, a PayPal invoice is sent.',false,true,true,2,52,null,null,null),
 ('intl-wise','gateway','wise','USD','انتقال بانکی Wise (دلار، یورو، پوند)','Wise bank transfer (USD, EUR, GBP)','مشخصات حساب پس از تأیید سفارش اعلام می‌شود.','Account details are shared after the order is confirmed.',false,true,true,2,53,null,null,null),
 ('intl-sepa','gateway','sepa','USD','انتقال SEPA (یورو)','SEPA transfer (EUR)','مشخصات حساب پس از تأیید سفارش اعلام می‌شود.','Account details are shared after the order is confirmed.',false,true,true,2,54,null,null,null),
 ('intl-aed','gateway','bank_aed','USD','انتقال بانکی درهم امارات','UAE dirham bank transfer (AED)','مشخصات حساب پس از تأیید سفارش اعلام می‌شود.','Account details are shared after the order is confirmed.',false,true,true,2,55,null,null,null),
 ('intl-skrill','gateway','skrill','USD','اسکریل','Skrill','پس از فعال‌سازی، لینک پرداخت ارسال می‌شود.','After activation, a payment link is sent.',false,true,true,2,56,null,null,null),
 ('intl-payoneer','gateway','payoneer','USD','پایونیر','Payoneer','پس از فعال‌سازی، درخواست پرداخت ارسال می‌شود.','After activation, a payment request is sent.',false,true,true,2,57,null,null,null),
 -- Crypto payment gateways (merchant account required)
 ('cgw-nowpayments','gateway','nowpayments','CRYPTO','درگاه کریپتو NOWPayments','NOWPayments crypto gateway','پس از فعال‌سازی، صورت‌حساب کریپتویی ارسال می‌شود.','After activation, a crypto invoice is sent.',false,true,true,1,70,null,null,null),
 ('cgw-binancepay','gateway','binancepay','CRYPTO','بایننس پی','Binance Pay','پس از فعال‌سازی، صورت‌حساب کریپتویی ارسال می‌شود.','After activation, a crypto invoice is sent.',false,true,true,1,71,null,null,null),
 ('cgw-cryptomus','gateway','cryptomus','CRYPTO','کریپتوموس','Cryptomus','پس از فعال‌سازی، صورت‌حساب کریپتویی ارسال می‌شود.','After activation, a crypto invoice is sent.',false,true,true,1,72,null,null,null),
 ('cgw-coinpayments','gateway','coinpayments','CRYPTO','کوین‌پیمنتس','CoinPayments','پس از فعال‌سازی، صورت‌حساب کریپتویی ارسال می‌شود.','After activation, a crypto invoice is sent.',false,true,true,1,73,null,null,null),
 ('cgw-coingate','gateway','coingate','CRYPTO','کوین‌گیت','CoinGate','پس از فعال‌سازی، صورت‌حساب کریپتویی ارسال می‌شود.','After activation, a crypto invoice is sent.',false,true,true,1,74,null,null,null),
 ('cgw-coinbase','gateway','coinbase','CRYPTO','کوین‌بیس کامرس','Coinbase Commerce','پس از فعال‌سازی، صورت‌حساب کریپتویی ارسال می‌شود.','After activation, a crypto invoice is sent.',false,true,true,1,75,null,null,null),
 ('cgw-bitpay','gateway','bitpay','CRYPTO','بیت‌پی','BitPay','پس از فعال‌سازی، صورت‌حساب کریپتویی ارسال می‌شود.','After activation, a crypto invoice is sent.',false,true,true,1,76,null,null,null),
 -- Direct wallets on the owner's existing addresses
 ('eth-erc20','crypto','wallet','CRYPTO','اتریوم (ERC20)','Ethereum (ERC20)',null,null,false,true,false,1,28,'ETH','ERC20','0x1209b48eE202CB4A517926e36C12Aa0D861E85fF'),
 ('bnb-bep20','crypto','wallet','CRYPTO','بی‌ان‌بی (BEP20)','BNB (BEP20)',null,null,false,true,false,1,29,'BNB','BEP20','0x1209b48eE202CB4A517926e36C12Aa0D861E85fF'),
 ('usdc-polygon','crypto','wallet','CRYPTO','USDC روی پالیگان','USDC on Polygon',null,null,false,true,false,1,29,'USDC','Polygon','0x1209b48eE202CB4A517926e36C12Aa0D861E85fF'),
 ('eurt-erc20','crypto','wallet','CRYPTO','یورو تتر (EURT ERC20)','Euro Tether (EURT ERC20)',null,null,false,true,false,1,29,'EURT','ERC20','0x1209b48eE202CB4A517926e36C12Aa0D861E85fF'),
 ('trx-trc20','crypto','wallet','CRYPTO','ترون (TRX)','TRON (TRX)',null,null,false,true,false,1,29,'TRX','TRC20','TGsgMWhRoxjWZb187A6hxTtSaavTEyQtdZ')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.landing_settings ADD COLUMN IF NOT EXISTS contract_address text;
ALTER TABLE public.landing_settings ADD COLUMN IF NOT EXISTS contract_network text NOT NULL DEFAULT 'BNB Smart Chain (BEP-20)';
ALTER TABLE public.landing_settings ADD COLUMN IF NOT EXISTS contract_public boolean NOT NULL DEFAULT false;
ALTER TABLE public.landing_settings ADD CONSTRAINT landing_settings_contract_format CHECK (contract_address IS NULL OR contract_address ~ '^0x[0-9a-fA-F]{40}$');
ALTER TABLE public.landing_settings ADD CONSTRAINT landing_settings_contract_public_needs_address CHECK (NOT contract_public OR contract_address IS NOT NULL);

UPDATE public.landing_items SET status = 'contract' WHERE section = 'token_fact' AND title_en = 'Contract status';
UPDATE public.landing_items SET value_en = 'BNB Smart Chain (BEP-20)', value_fa = 'بی‌ان‌بی اسمارت چین (BEP-20)' WHERE section = 'token_fact' AND title_en = 'Network';