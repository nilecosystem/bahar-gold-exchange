import { createFileRoute } from "@tanstack/react-router";
import { storePageHead } from "@/lib/page-head";
import { useI18n } from "@/lib/i18n";
import { DELIVERY, VALIDITY } from "@/lib/digital-terms";

export const Route = createFileRoute("/rules")({
  staticData: { sitemap: true },
  head: () => storePageHead("قوانین فروش محصولات دیجیتال", "شرایط خرید، مدت اعتبار، روش تحویل، بازگشت وجه، اصالت و شفافیت قیمت در NileEcosystem.com."),
  component: Rules,
});

type Sec = { title: string; items: string[] };
const fa: Sec[] = [
  { title: "۱. شرایط عمومی", items: ["خرید از فروشگاه به معنی پذیرش قوانین محصول و شرایط ارائه‌دهنده اصلی است.", "مشخصات، امکانات، محدودیت‌ها و مدت اعتبار هر محصول قبل از خرید نمایش داده می‌شود.", "تمام قیمت‌ها به دلار و تومان قابل نمایش هستند.", "قیمت نهایی هنگام ثبت سفارش محاسبه و قبل از پرداخت اعلام می‌شود.", "مالیات، هزینه‌های تأمین و کارمزدهای احتمالی شفاف اعلام می‌شوند."] },
  { title: "۲. انواع محصولات", items: ["اشتراک هوش مصنوعی", "نرم‌افزار و لایسنس", "ابزارهای طراحی", "ابزارهای برنامه‌نویسی", "فضای ابری", "محصولات آموزشی", "قالب و فایل دیجیتال", "خدمات میزبانی", "eSIM و خدمات ارتباطی", "کارت هدیه و اعتبار دیجیتال"] },
  { title: "۳. مدت اعتبار", items: Object.values(VALIDITY).map((v) => v.fa) },
  { title: "۴. روش تحویل", items: [...Object.values(DELIVERY).map((v) => v.fa), "اطلاعات ورود، رمز عبور یا حساب مشترک ناامن به مشتری تحویل داده نمی‌شود."] },
  { title: "۵. شرایط بازگشت وجه", items: ["اگر محصول تحویل نشده باشد، مشتری می‌تواند درخواست بررسی و بازپرداخت ثبت کند.", "اگر کد فعال‌سازی نامعتبر باشد و مشکل از فروشگاه یا تأمین‌کننده باشد، درخواست جایگزینی یا بازپرداخت بررسی می‌شود.", "محصولات مصرف‌شده، فعال‌شده یا شخصی‌سازی‌شده تابع شرایط بازپرداخت اعلام‌شده قبل از خرید و قوانین لازم‌الاجرا هستند.", "هیچ محصولی بدون توضیح روشن، به‌صورت مطلق غیرقابل استرداد اعلام نمی‌شود.", "مشکلات فنی توسط پشتیبانی بررسی می‌شوند."] },
  { title: "۶. مسئولیت مشتری", items: ["مشتری باید مشخصات و سازگاری محصول را پیش از خرید بررسی کند.", "مشتری نباید کد یا لایسنس خود را در اختیار دیگران قرار دهد.", "استفاده باید مطابق قوانین سرویس‌دهنده اصلی باشد.", "محدودیت‌های منطقه‌ای و سنی محصول پیش از سفارش اعلام می‌شوند."] },
  { title: "۷. اصالت و مجوز فروش", items: ["فروشگاه فقط محصولات قانونی و دارای منبع تأمین معتبر عرضه می‌کند.", "محصولات از تأمین‌کنندگان مجاز یا کانال رسمی تهیه می‌شوند.", "اشتراک‌هایی که ارائه‌دهنده آن‌ها فروش مجدد را ممنوع کرده، به‌عنوان اشتراک مستقل فروخته نمی‌شوند.", "فروش حساب‌های سرقتی، اشتراک‌های غیرمجاز، لایسنس‌های جعلی یا محصولات ناقض حقوق مالکیت فکری ممنوع است."] },
  { title: "۸. پشتیبانی", items: ["هر سفارش شناسه سفارش دارد.", "مشاهده وضعیت سفارش در «سفارش‌های من».", "ثبت درخواست پشتیبانی، گزارش مشکل فعال‌سازی و درخواست بازپرداخت یا جایگزینی در بخش «پشتیبانی»."] },
  { title: "۹. شفافیت قیمت", items: ["قیمت دلاری، نرخ تبدیل، کارمزد تبدیل، مالیات احتمالی و قیمت نهایی به‌صورت جداگانه نمایش داده می‌شوند."] },
  { title: "۱۰. حریم خصوصی و امنیت", items: ["اطلاعات مشتری فقط برای پردازش سفارش و ارائه خدمات استفاده می‌شود.", "اطلاعات محرمانه و رمزهای شخصی کاربران در توضیحات سفارش یا پنل عمومی ذخیره نمی‌شوند."] },
];
const en: Sec[] = [
  { title: "1. General terms", items: ["Buying from the store means accepting the product rules and the original provider's terms.", "Specs, features, limits and validity of every product are shown before purchase.", "All prices can be shown in USD and toman.", "The final price is calculated when the order is placed and shown before payment.", "Taxes, supply costs and any fees are disclosed transparently."] },
  { title: "2. Product types", items: ["AI subscriptions", "Software & licences", "Design tools", "Programming tools", "Cloud storage", "Educational products", "Templates & digital files", "Hosting services", "eSIM & telecom services", "Gift cards & digital credit"] },
  { title: "3. Validity", items: Object.values(VALIDITY).map((v) => v.en) },
  { title: "4. Delivery method", items: [...Object.values(DELIVERY).map((v) => v.en), "Login details, passwords or unsafe shared accounts are never delivered."] },
  { title: "5. Refunds", items: ["If the product was not delivered, the customer can request a review and refund.", "If an activation code is invalid due to the store or supplier, a replacement or refund is reviewed.", "Used, activated or personalised products follow the refund terms stated before purchase and applicable law.", "No product is declared absolutely non-refundable without a clear explanation.", "Technical issues are reviewed by support."] },
  { title: "6. Customer responsibility", items: ["Check product specs and compatibility before buying.", "Do not share your code or licence with others.", "Use must follow the original provider's rules.", "Regional and age restrictions are shown before ordering."] },
  { title: "7. Authenticity & licensing", items: ["Only legal products from verified supply sources are offered.", "Products come from authorized suppliers or official channels.", "Subscriptions whose provider forbids resale are not sold as standalone subscriptions.", "Stolen accounts, unauthorized subscriptions, fake licences or IP-infringing products are prohibited."] },
  { title: "8. Support", items: ["Every order has an order ID.", "View order status in “My orders”.", "Open a support request, report an activation problem or request a refund/replacement in “Support”."] },
  { title: "9. Price transparency", items: ["USD price, exchange rate, conversion fee, possible tax and final price are shown separately."] },
  { title: "10. Privacy & security", items: ["Customer data is used only to process orders and provide services.", "Confidential data and personal passwords are never stored in order notes or public panels."] },
];

function Rules() {
  const { lang } = useI18n();
  const secs = lang === "fa" ? fa : en;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-primary">{lang === "fa" ? "قوانین فروش محصولات دیجیتال NILUSDT" : "NILUSDT digital product sales rules"}</h1>
      <div className="space-y-4">
        {secs.map((s) => (
          <section key={s.title} className="rounded-xl border border-border bg-card/90 p-5">
            <h2 className="mb-2 font-semibold">{s.title}</h2>
            <ul className="list-disc space-y-1 ps-5 text-sm text-muted-foreground">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </section>
        ))}
      </div>
    </main>
  );
}
