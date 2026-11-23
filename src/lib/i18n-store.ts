/** Digital store strings (gift card regions, redeem guides, digital delivery), merged into i18n.tsx. Every key has fa + en. */
const tail = {
  fa: "\n\nنکته: کد را با هیچ‌کس به اشتراک نگذارید. اگر صفحه‌ها متفاوت بود، راهنمای رسمی همان سرویس را دنبال کنید. اگر کد کار نکرد، از «پشتیبانی» درخواست بررسی یا جایگزینی ثبت کنید.",
  en: "\n\nNote: never share the code with anyone. If the screens look different, follow the provider's official help page. If the code does not work, open a request in Support for review or replacement.",
};
const guide = (fa: string, en: string) => ({ fa: fa + tail.fa, en: en + tail.en });

export const storeDict = {
  giftRegion: { fa: "ریجن", en: "Region" },
  giftAllRegions: { fa: "موجود در همهٔ ریجن‌ها — ریجن را هنگام خرید انتخاب کنید", en: "Available in every region — choose yours at checkout" },
  giftChooseRegion: { fa: "ریجن کارت را انتخاب کنید", en: "Choose the card region" },
  giftRegionWarn: { fa: "ریجن کارت باید با کشور حساب شما (Apple ID، گوگل، PSN، ایکس‌باکس و…) یکی باشد؛ کارت ریجن دیگر روی حساب شما فعال نمی‌شود.", en: "The card region must match the country of your account (Apple ID, Google, PSN, Xbox…); a card from another region cannot be redeemed on it." },
  giftRegionRequired: { fa: "اول ریجن کارت را انتخاب کنید.", en: "Choose the card region first." },
  giftSamePrice: { fa: "قیمت برای همهٔ ریجن‌ها یکسان است", en: "Same price for every region" },
  giftRialEq: { fa: "معادل ریالی", en: "Rial equivalent" },
  rialUnit: { fa: "ریال", en: "rial" },
  priceFormula: { fa: "قیمت = قیمت دلاری × (نرخ دلار امروز + ۲۰٬۰۰۰ تومان)", en: "Price = USD price × (today's USD rate + 20,000 toman)" },
  seeRates: { fa: "نرخ امروز", en: "Today's rate" },
  redeemHowTo: { fa: "راهنمای فعال‌سازی", en: "How to redeem" },
  redeemGuidesTitle: { fa: "راهنمای فعال‌سازی گیفت کارت‌ها", en: "Gift card redeem guides" },
  digitalOnlyDelivery: { fa: "تحویل دیجیتال: کد یا فعال‌سازی در پنل کاربری شما تحویل می‌شود. ارسال پستی یا تحویل حضوری نداریم.", en: "Digital delivery: the code or activation is delivered in your account panel. No shipping or pickup." },
  deliveryDigital: { fa: "تحویل دیجیتال", en: "Digital delivery" },
  markDelivered: { fa: "ثبت تحویل", en: "Mark delivered" },
  admRegions: { fa: "ریجن‌های گیفت کارت", en: "Gift card regions" },
  admRegionsHelp: { fa: "ریجن‌هایی که مشتری هنگام خرید گیفت کارت می‌تواند انتخاب کند. ریجنی را که نمی‌توانید تأمین کنید خاموش کنید. قیمت برای همهٔ ریجن‌ها یکسان است.", en: "Regions customers can choose when buying a gift card. Switch off any region you cannot supply. Prices are the same for every region." },
  regionCode: { fa: "کد ریجن (مثل US)", en: "Region code (e.g. US)" },
  addRegion: { fa: "افزودن ریجن", en: "Add region" },
  invalidRegion: { fa: "کد ریجن باید ۲ تا ۶ حرف لاتین بزرگ باشد و نام فارسی و انگلیسی داشته باشد.", en: "Region code must be 2–6 capital letters with Persian and English names." },
  requiresRegion: { fa: "مشتری ریجن را انتخاب کند (گیفت کارت)", en: "Customer chooses a region (gift card)" },
  redeemGuideLabel: { fa: "راهنمای فعال‌سازی", en: "Redeem guide" },
  invalid_region: { fa: "ریجن انتخاب‌شده در دسترس نیست؛ ریجن دیگری انتخاب کنید.", en: "The selected region is unavailable; choose another region." },

  rgAppleT: { fa: "راهنمای فعال‌سازی گیفت کارت اپل", en: "How to redeem an Apple Gift Card" },
  rgAppleB: guide(
    "۱. مطمئن شوید ریجن کارت با کشور Apple Account شما یکی است.\n۲. آیفون/آیپد: App Store را باز کنید، روی عکس پروفایل (بالا سمت راست) بزنید و «Redeem Gift Card or Code» را انتخاب کنید.\n۳. مک: App Store را باز کنید، روی نام خود (پایین سمت چپ) بزنید و «Redeem Gift Card» را انتخاب کنید.\n۴. «Enter Code Manually» را بزنید، کد را وارد و تأیید کنید. اعتبار به Apple Account شما اضافه می‌شود.",
    "1. Make sure the card region matches the country of your Apple Account.\n2. iPhone/iPad: open the App Store, tap your profile photo (top right) and choose “Redeem Gift Card or Code”.\n3. Mac: open the App Store, click your name (bottom left) and choose “Redeem Gift Card”.\n4. Tap “Enter Code Manually”, type the code and confirm. The balance is added to your Apple Account.",
  ),
  rgGoogleT: { fa: "راهنمای فعال‌سازی گیفت کارت گوگل‌پلی", en: "How to redeem a Google Play gift card" },
  rgGoogleB: guide(
    "۱. ریجن کارت باید با کشور حساب Google Play شما یکی باشد.\n۲. برنامهٔ Play Store را باز کنید، روی آیکون پروفایل بزنید و «Payments & subscriptions» › «Redeem code» را انتخاب کنید.\n۳. یا در کامپیوتر به play.google.com/redeem بروید و وارد حساب شوید.\n۴. کد را وارد کنید و «Redeem» را بزنید.",
    "1. The card region must match your Google Play country.\n2. Open the Play Store app, tap your profile icon and choose “Payments & subscriptions” › “Redeem code”.\n3. Or on a computer, go to play.google.com/redeem and sign in.\n4. Enter the code and tap “Redeem”.",
  ),
  rgPsnT: { fa: "راهنمای فعال‌سازی گیفت کارت پلی‌استیشن (PSN)", en: "How to redeem a PlayStation (PSN) gift card" },
  rgPsnB: guide(
    "۱. ریجن کارت باید با ریجن حساب PlayStation Network شما یکی باشد.\n۲. PS5: وارد PlayStation Store شوید، منوی «…» بالای صفحه را باز کنید و «Redeem Code» را بزنید. PS4: در PlayStation Store گزینهٔ «Redeem Codes» را انتخاب کنید.\n۳. وب: در store.playstation.com روی آواتار خود بزنید و «Redeem Code» را انتخاب کنید.\n۴. کد ۱۲ کاراکتری را وارد و تأیید کنید؛ اعتبار به کیف پول PSN اضافه می‌شود.",
    "1. The card region must match your PlayStation Network account region.\n2. PS5: open PlayStation Store, select the “…” menu at the top and choose “Redeem Code”. PS4: in PlayStation Store choose “Redeem Codes”.\n3. Web: on store.playstation.com select your avatar and choose “Redeem Code”.\n4. Enter the 12-character code and confirm; the funds go to your PSN wallet.",
  ),
  rgXboxT: { fa: "راهنمای فعال‌سازی گیفت کارت ایکس‌باکس", en: "How to redeem an Xbox gift card" },
  rgXboxB: guide(
    "۱. ریجن کارت باید با کشور/ریجن حساب مایکروسافت شما یکی باشد.\n۲. وب: به redeem.microsoft.com بروید، وارد حساب شوید و کد ۲۵ کاراکتری را وارد کنید.\n۳. کنسول: دکمهٔ Xbox › Store › «Redeem» و سپس کد را وارد کنید.\n۴. تأیید کنید؛ اعتبار به حساب مایکروسافت شما اضافه می‌شود.",
    "1. The card region must match your Microsoft account country/region.\n2. Web: go to redeem.microsoft.com, sign in and enter the 25-character code.\n3. Console: press the Xbox button › Store › “Redeem”, then enter the code.\n4. Confirm; the balance is added to your Microsoft account.",
  ),
  rgSteamT: { fa: "راهنمای فعال‌سازی گیفت کارت استیم", en: "How to redeem a Steam gift card" },
  rgSteamB: guide(
    "۱. ریجن و ارز کارت را بررسی کنید؛ استیم بعضی ارزها را بر اساس ریجن حساب تبدیل یا محدود می‌کند.\n۲. در برنامه یا سایت استیم، منوی حساب › «Account details» › «Add funds to your Steam Wallet» › «Redeem a Steam Gift Card or Wallet Code» را باز کنید؛ یا به store.steampowered.com/account/redeemwalletcode بروید.\n۳. کد را وارد کنید و ادامه دهید؛ اعتبار به Steam Wallet اضافه می‌شود.",
    "1. Check the card's region and currency; Steam converts or restricts some currencies by account region.\n2. In the Steam app or website open your account menu › “Account details” › “Add funds to your Steam Wallet” › “Redeem a Steam Gift Card or Wallet Code”, or visit store.steampowered.com/account/redeemwalletcode.\n3. Enter the code and continue; the funds are added to your Steam Wallet.",
  ),
  rgNetflixT: { fa: "راهنمای فعال‌سازی گیفت کارت نتفلیکس", en: "How to redeem a Netflix gift card" },
  rgNetflixB: guide(
    "۱. کارت باید مربوط به همان کشوری باشد که حساب نتفلیکس شما در آن ثبت شده است.\n۲. در مرورگر به netflix.com/redeem بروید و وارد حساب شوید یا حساب بسازید.\n۳. کد PIN را وارد کنید و «Redeem» را بزنید. اعتبار به‌طور خودکار هزینهٔ اشتراک را پرداخت می‌کند.",
    "1. The gift card must be for the same country as your Netflix account.\n2. In a browser go to netflix.com/redeem and sign in or create an account.\n3. Enter the PIN and select “Redeem”. The balance pays your membership automatically.",
  ),
  rgSpotifyT: { fa: "راهنمای فعال‌سازی گیفت کارت اسپاتیفای", en: "How to redeem a Spotify gift card" },
  rgSpotifyB: guide(
    "۱. کارت باید مربوط به همان کشور حساب اسپاتیفای شما باشد.\n۲. در مرورگر به spotify.com/redeem بروید و وارد حساب شوید.\n۳. کد PIN را وارد و تأیید کنید؛ اشتراک Premium به اندازهٔ ارزش کارت فعال می‌شود.",
    "1. The card must be for the same country as your Spotify account.\n2. In a browser go to spotify.com/redeem and log in.\n3. Enter the PIN and confirm; Premium is applied for the value of the card.",
  ),
  rgAmazonT: { fa: "راهنمای فعال‌سازی گیفت کارت آمازون", en: "How to redeem an Amazon gift card" },
  rgAmazonB: guide(
    "۱. گیفت کارت آمازون فقط در همان سایتی کار می‌کند که برایش صادر شده (مثلاً amazon.com برای آمریکا و amazon.co.uk برای انگلستان).\n۲. در همان سایت آمازون وارد حساب شوید و «Account» › «Gift cards» › «Redeem a gift card» را باز کنید.\n۳. Claim code را وارد کنید و «Apply to your balance» را بزنید.",
    "1. Amazon gift cards work only on the Amazon site they were issued for (for example amazon.com for the US, amazon.co.uk for the UK).\n2. Sign in on that Amazon site and open “Account” › “Gift cards” › “Redeem a gift card”.\n3. Enter the claim code and select “Apply to your balance”.",
  ),
  rgRazerT: { fa: "راهنمای فعال‌سازی Razer Gold", en: "How to redeem a Razer Gold PIN" },
  rgRazerB: guide(
    "۱. بررسی کنید ریجن PIN با ریجن کیف پول Razer Gold شما یکی باشد (بعضی PINها جهانی هستند).\n۲. در gold.razer.com وارد حساب شوید و «Reload» › «Razer Gold PIN» را انتخاب کنید.\n۳. PIN را وارد و تأیید کنید؛ اعتبار به کیف پول Razer Gold اضافه می‌شود.",
    "1. Check that the PIN region matches your Razer Gold wallet region (some PINs are global).\n2. Sign in at gold.razer.com and choose “Reload” › “Razer Gold PIN”.\n3. Enter the PIN and confirm; the balance is added to your Razer Gold wallet.",
  ),
  rgUberT: { fa: "راهنمای فعال‌سازی گیفت کارت اوبر", en: "How to redeem an Uber gift card" },
  rgUberB: guide(
    "۱. کارت باید با کشور و ارز حساب اوبر شما یکی باشد.\n۲. برنامهٔ Uber را باز کنید و «Account» › «Wallet» › «Add funds» یا «Redeem gift card» را انتخاب کنید.\n۳. کد را وارد و تأیید کنید؛ اعتبار برای سفر و Uber Eats (هرجا پشتیبانی شود) استفاده می‌شود.",
    "1. The gift card must match the country and currency of your Uber account.\n2. Open the Uber app and choose “Account” › “Wallet” › “Add funds” or “Redeem gift card”.\n3. Enter the code and confirm; the credit is used for rides and Uber Eats where supported.",
  ),
  rgVisaT: { fa: "راهنمای استفاده از کارت پیش‌پرداخت ویزا", en: "How to use a prepaid Visa card" },
  rgVisaB: guide(
    "۱. کارت پیش‌پرداخت ویزا مثل یک کارت بانکی معمولی برای پرداخت آنلاین استفاده می‌شود و کدی نیست که در برنامه‌ای وارد شود.\n۲. از شماره کارت، تاریخ انقضا و CVV دریافتی استفاده کنید؛ اگر صادرکننده خواست، کارت و آدرس صورتحساب را در سایت صادرکننده (در جزئیات کارت) ثبت کنید.\n۳. پیش از پرداخت بررسی کنید کارت در کدام کشورها، فروشگاه‌ها و با چه ارزی قابل استفاده است؛ بعضی فروشگاه‌ها کارت پیش‌پرداخت نمی‌پذیرند.",
    "1. A prepaid Visa card is used like a normal card for online payments; it is not a code you redeem in an app.\n2. Use the card number, expiry date and CVV you receive; if the issuer asks, register the card and its billing address on the issuer's website shown in the card details.\n3. Before paying, check which countries, merchants and currency the card supports; some merchants do not accept prepaid cards.",
  ),
} as const;
