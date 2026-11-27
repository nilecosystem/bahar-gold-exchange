# بازسازی بخش پرداخت پنل مدیر: ایران / بین‌الملل / کریپتو

## هدف
پرداخت‌ها در سه گروه جدا مدیریت شوند و هر روشی که مدیر فعال کند، برای همه بخش‌ها (فروشگاه، پلن‌های سرمایه‌گذاری، پیش‌فروش توکن) قابل استفاده باشد.

## گروه‌ها
1. **ایران (تومان)**
   - کارت‌به‌کارت: نمایش شماره کارت/شبا و نام صاحب حساب → مشتری رسید (عکس) و شماره پیگیری را ارسال می‌کند → مدیر تأیید یا رد می‌کند.
   - درگاه‌های بانکی ایران (زرین‌پال، آیدی‌پی و...): در فهرست قابل تعریف، ولی تا اتصال واقعی «به‌زودی» می‌مانند (پرداخت ساختگی نمی‌سازیم).
2. **بین‌المللی (دلار/یورو و...)**
   - حواله بانکی (SWIFT/IBAN) و روش‌های مشابه: اطلاعات حساب → ارسال رسید → تأیید مدیر.
   - پی‌پال: همان اتصال فعلی (واقعی فقط بعد از اتصال حساب Live).
3. **کریپتو**: همان روش فعلی با ثبت TXID و تأیید مدیر.

## پنل مدیر
- تب «روش‌ها» با سه زیربخش ایران / بین‌الملل / کریپتو؛ افزودن، ویرایش، فعال/غیرفعال، کارمزد، حداقل/حداکثر.
- برای هر روش، تیک‌های «فروشگاه / سرمایه‌گذاری / پیش‌فروش» (پیش‌فرض: همه روشن).
- صف «رسیدهای در انتظار تأیید» با نمایش عکس رسید، مبلغ، مشتری و دکمه تأیید/رد؛ همه اقدامات در لاگ ثبت می‌شوند.

## سمت مشتری
- در صفحه پرداخت سفارش، سرمایه‌گذاری و پیش‌فروش: انتخاب روش، دیدن اطلاعات حساب، آپلود رسید و دیدن وضعیت.
- مبلغ تومانی از نرخ روز سرور محاسبه می‌شود (نه از مرورگر).

## سایر موارد
- گیفت‌کارت‌ها دیگر نیاز به تأیید هویت ندارند؛ خدمات حساس مثل قبل.
- بودجه تبلیغات: ۵۰٪ فروش. چون فعلاً فروشی ثبت نشده، بودجه صفر است و تبلیغی اجرا نمی‌شود؛ گزارش فروش ماهانه در پنل برای محاسبه بودجه نمایش داده می‌شود.

## محدودیت‌ها
- هیچ پرداختی بدون تأیید مدیر «پرداخت‌شده» نمی‌شود.
- درگاه‌هایی که API واقعی ندارند فعال نمی‌شوند تا اطلاعات اتصال داده شود.
- اطلاعات حساب‌ها (شماره کارت، IBAN) را شما در پنل وارد می‌کنید؛ چیزی از خودم نمی‌سازم.

## Technical details
- Migration: `payment_methods.region` ('iran','international','crypto'), `scopes text[]` default {shop,invest,presale}; kinds add 'bank_transfer'; provider `manual_receipt` (adapter manual_receipt, live).
- `payments`: receipt_path, receipt_reference, receipt_submitted_at; RPC `payment_submit_receipt`, admin RPC `payment_admin_verify_receipt` (amount check → `_payment_complete`), reject via existing set_status.
- Private storage bucket `payment-receipts`; owner upload to `<uid>/...`, admin read.
- `checkout_methods`, `submit_invest_deposit`, presale phase methods filter by scope; toman amount_due = total_usd × usd_rate server-side.
- KYC: products in gift-card categories bypass min_kyc in `place_order`/`payment_method_ok`.
- Tests for scope filtering, receipt state transitions, gift-card KYC bypass.
