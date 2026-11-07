import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "fa" | "en";

const dict = {
  assistant: { fa: "دستیار سکه", en: "Coin assistant" },
  askAssistant: { fa: "پرسش درباره سکه و تحویل", en: "Ask about coins & pickup" },
  newChat: { fa: "گفت‌وگوی جدید", en: "New conversation" },
  deleteChat: { fa: "حذف گفت‌وگو", en: "Delete conversation" },
  chatQuestion: { fa: "پرسش شما", en: "Your question" },
  chatPlaceholder: { fa: "درباره سکه‌ها یا تحویل بپرسید…", en: "Ask about coins or pickup…" },
  chatEmpty: { fa: "چه پرسشی درباره سکه‌ها دارید؟", en: "What would you like to know about coins?" },
  chatThinking: { fa: "در حال بررسی…", en: "Considering your question…" },
  chatReasoning: { fa: "خلاصه بررسی", en: "Reasoning summary" },
  chatStop: { fa: "توقف پاسخ", en: "Stop response" },
  chatStopped: { fa: "پاسخ متوقف شد", en: "Response stopped" },
  chatPrivacy: { fa: "تاریخچه فقط در این مرورگر نگه‌داری می‌شود. اطلاعات بانکی و کد تحویل را وارد نکنید.", en: "History stays in this browser. Do not share bank details or pickup codes." },
  chatDisclaimer: { fa: "پاسخ هوش مصنوعی ممکن است خطا داشته باشد؛ شرایط نهایی را با پشتیبانی تأیید کنید.", en: "AI answers can be mistaken; confirm final arrangements with support." },
  chatStorageError: { fa: "ذخیره تاریخچه در این مرورگر ممکن نیست.", en: "History could not be saved in this browser." },
  chatSignIn: { fa: "برای دریافت پاسخ وارد حساب شوید.", en: "Sign in to receive an answer." },
  chatDelivery: { fa: "برای تحویل سکه چه مدارکی لازم است؟", en: "What do I need for coin pickup?" },
  chatDifference: { fa: "تفاوت سکه تمام، نیم و ربع چیست؟", en: "How do full, half and quarter coins differ?" },
  chatPayment: { fa: "پرداخت آنلاین فعال است؟", en: "Is online payment available?" },
  chatUnavailable: { fa: "دستیار فعلاً در دسترس نیست.", en: "The assistant is currently unavailable." },
  brand: { fa: "سکه بهار", en: "Bahar Coin" },
  navPrices: { fa: "قیمت‌ها", en: "Prices" },
  navOrders: { fa: "سفارش‌های من", en: "My orders" },
  navAccount: { fa: "حساب و احراز هویت", en: "Account & ID" },
  navSupport: { fa: "پشتیبانی", en: "Support" },
  navAdmin: { fa: "مدیریت", en: "Admin" },
  signIn: { fa: "ورود", en: "Sign in" },
  signOut: { fa: "خروج", en: "Sign out" },
  heroTitle: { fa: "سکه بهار آزادی، با قیمت لحظه‌ای و شفاف", en: "Bahar Azadi gold coins at a clear live price" },
  heroSub: { fa: "خرید امن، احراز هویت کامل و تحویل حضوری در شعبه با کد یک‌بار مصرف.", en: "Secure buying, full ID checks, and in-branch pickup with a one-time code." },
  live: { fa: "زنده", en: "Live" },
  paused: { fa: "فروش موقتاً متوقف است", en: "Sales are paused" },
  updated: { fa: "به‌روزرسانی", en: "Updated" },
  buyPrice: { fa: "قیمت خرید شما", en: "You pay" },
  sellPrice: { fa: "قیمت بازخرید", en: "Buy-back" },
  buy: { fa: "خرید", en: "Buy" },
  stock: { fa: "موجودی", en: "In stock" },
  outOfStock: { fa: "ناموجود", en: "Out of stock" },
  toman: { fa: "تومان", en: "Toman" },
  howPrice: { fa: "قیمت چطور محاسبه می‌شود؟", en: "How is the price calculated?" },
  howPriceBody: {
    fa: "ارزش طلای خالص سکه (وزن × عیار × انس جهانی × نرخ دلار) + حق ضرب، به‌علاوه نیم درصد اختلاف خرید و فروش.",
    en: "Fine gold value (weight × purity × world gold price × dollar rate) + minting premium, plus half of the buy/sell spread.",
  },
  trust1: { fa: "هر سکه شماره سریال دارد", en: "Every coin has a serial number" },
  trust2: { fa: "تحویل فقط با کارت ملی و کد", en: "Pickup only with ID card and code" },
  trust3: { fa: "کارت بانکی به نام خودتان", en: "Bank card in your own name" },
  email: { fa: "ایمیل", en: "Email" },
  password: { fa: "رمز عبور", en: "Password" },
  fullName: { fa: "نام و نام خانوادگی", en: "Full name" },
  signUp: { fa: "ثبت‌نام", en: "Sign up" },
  haveAccount: { fa: "حساب دارید؟ وارد شوید", en: "Have an account? Sign in" },
  noAccount: { fa: "حساب ندارید؟ ثبت‌نام کنید", en: "No account? Sign up" },
  google: { fa: "ادامه با گوگل", en: "Continue with Google" },
  checkEmail: { fa: "ایمیل تأیید برایتان فرستاده شد. لطفاً صندوق خود را ببینید.", en: "We sent you a confirmation email. Please check your inbox." },
  or: { fa: "یا", en: "or" },
  mobile: { fa: "شماره موبایل", en: "Mobile number" },
  nationalId: { fa: "کد ملی", en: "National ID" },
  cardNumber: { fa: "شماره کارت بانکی", en: "Bank card number" },
  submitKyc: { fa: "ارسال برای بررسی", en: "Submit for review" },
  kycTitle: { fa: "احراز هویت", en: "Identity check" },
  kycHelp: {
    fa: "برای خرید باید هویت شما تأیید شود. شماره موبایل و کارت بانکی باید به نام خود شما باشد.",
    en: "You must be verified to buy. The mobile number and bank card must be in your own name.",
  },
  kyc_none: { fa: "ارسال نشده", en: "Not submitted" },
  kyc_pending: { fa: "در حال بررسی", en: "Under review" },
  kyc_approved: { fa: "تأیید شده", en: "Verified" },
  kyc_rejected: { fa: "رد شده", en: "Rejected" },
  invalid_national_id: { fa: "کد ملی معتبر نیست", en: "National ID is not valid" },
  invalid_card: { fa: "شماره کارت معتبر نیست", en: "Card number is not valid" },
  invalid_mobile: { fa: "موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد", en: "Mobile must start with 09 and have 11 digits" },
  invalid_name: { fa: "نام را وارد کنید", en: "Enter your name" },
  saved: { fa: "ذخیره شد", en: "Saved" },
  quantity: { fa: "تعداد", en: "Quantity" },
  branch: { fa: "شعبه تحویل", en: "Pickup branch" },
  total: { fa: "جمع کل", en: "Total" },
  placeOrder: { fa: "ثبت سفارش", en: "Place order" },
  priceLockNote: {
    fa: "قیمت نهایی در لحظه ثبت سفارش محاسبه و قفل می‌شود.",
    en: "The final price is calculated and locked when you place the order.",
  },
  needKyc: { fa: "برای خرید ابتدا احراز هویت را کامل کنید.", en: "Complete your identity check before buying." },
  goKyc: { fa: "رفتن به احراز هویت", en: "Go to identity check" },
  orderPlaced: { fa: "سفارش ثبت شد", en: "Order placed" },
  kyc_required: { fa: "احراز هویت شما هنوز تأیید نشده است", en: "Your identity is not verified yet" },
  out_of_stock: { fa: "موجودی کافی نیست", en: "Not enough stock" },
  sales_closed: { fa: "فروش موقتاً متوقف است", en: "Sales are paused" },
  invalid_qty: { fa: "تعداد معتبر نیست (۱ تا ۱۰)", en: "Quantity must be 1 to 10" },
  genericError: { fa: "مشکلی پیش آمد، دوباره تلاش کنید", en: "Something went wrong, please try again" },
  noOrders: { fa: "هنوز سفارشی ندارید.", en: "You have no orders yet." },
  pickupCode: { fa: "کد تحویل", en: "Pickup code" },
  pickupCodeHelp: {
    fa: "این کد را فقط هنگام تحویل در شعبه به کارمند بگویید.",
    en: "Only tell this code to staff at the branch when you collect.",
  },
  st_pending_payment: { fa: "در انتظار پرداخت", en: "Awaiting payment" },
  st_paid: { fa: "پرداخت شد", en: "Paid" },
  st_ready: { fa: "آماده تحویل", en: "Ready for pickup" },
  st_handed_over: { fa: "تحویل داده شد", en: "Handed over" },
  st_cancelled: { fa: "لغو شد", en: "Cancelled" },
  paymentNote: {
    fa: "پرداخت آنلاین هنوز فعال نیست. پس از ثبت سفارش، تیم ما برای پرداخت با شما تماس می‌گیرد.",
    en: "Online payment is not active yet. After you order, our team will contact you to arrange payment.",
  },
  subject: { fa: "موضوع", en: "Subject" },
  message: { fa: "پیام", en: "Message" },
  send: { fa: "ارسال", en: "Send" },
  reply: { fa: "پاسخ", en: "Reply" },
  noTickets: { fa: "درخواستی ثبت نکرده‌اید.", en: "No requests yet." },
  admMarket: { fa: "بازار و قیمت", en: "Market & price" },
  admProducts: { fa: "سکه‌ها و موجودی", en: "Coins & stock" },
  admKyc: { fa: "احراز هویت", en: "ID checks" },
  admOrders: { fa: "سفارش‌ها", en: "Orders" },
  admTickets: { fa: "پشتیبانی", en: "Support" },
  goldOz: { fa: "انس جهانی طلا (دلار)", en: "World gold price (USD/oz)" },
  usdRate: { fa: "نرخ دلار (تومان)", en: "Dollar rate (Toman)" },
  spread: { fa: "اختلاف خرید و فروش (٪)", en: "Buy/sell spread (%)" },
  salesOpen: { fa: "فروش باز است", en: "Sales open" },
  save: { fa: "ذخیره", en: "Save" },
  premium: { fa: "حق ضرب (تومان)", en: "Minting premium (Toman)" },
  approve: { fa: "تأیید", en: "Approve" },
  reject: { fa: "رد", en: "Reject" },
  markPaid: { fa: "پرداخت شد", en: "Mark paid" },
  markReady: { fa: "آماده تحویل", en: "Mark ready" },
  cancel: { fa: "لغو", en: "Cancel" },
  handOver: { fa: "تحویل با کد", en: "Hand over with code" },
  wrongCode: { fa: "کد اشتباه است یا سفارش آماده تحویل نیست", en: "Wrong code, or order is not ready" },
  done: { fa: "انجام شد", en: "Done" },
  notAdmin: { fa: "این بخش فقط برای مدیران است.", en: "This area is for admins only." },
  nothing: { fa: "موردی نیست.", en: "Nothing here." },
  monthHandedOver: { fa: "تحویل‌شده در این ماه", en: "Handed over this month" },
} as const;

export type DictKey = keyof typeof dict;

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: DictKey) => string };
const I18nContext = createContext<Ctx>({ lang: "fa", setLang: () => {}, t: (k) => dict[k].fa });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fa");
  useEffect(() => {
    const saved = window.localStorage.getItem("lang");
    if (saved === "en" || saved === "fa") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    window.localStorage.setItem("lang", l);
  };
  const t = (k: DictKey) => dict[k][lang];
  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);

export function formatMoney(n: number | string | null | undefined, lang: Lang) {
  const v = Number(n ?? 0);
  return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 0 }).format(v);
}

export function formatDate(d: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
}

/** Map a database error message to a translated, user-friendly string. */
export function errorText(message: string | undefined, t: Ctx["t"]) {
  const known: DictKey[] = ["invalid_national_id", "invalid_card", "invalid_mobile", "invalid_name", "kyc_required", "out_of_stock", "sales_closed", "invalid_qty"];
  const hit = known.find((k) => message?.includes(k));
  return hit ? t(hit) : t("genericError");
}
