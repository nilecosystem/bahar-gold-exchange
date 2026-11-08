export const VALIDITY = {
  "1m": { fa: "یک‌ماهه", en: "1 month" },
  "3m": { fa: "سه‌ماهه", en: "3 months" },
  "6m": { fa: "شش‌ماهه", en: "6 months" },
  "1y": { fa: "یک‌ساله", en: "1 year" },
  lifetime: { fa: "دائمی (فقط با مجوز واقعی)", en: "Lifetime (only with a genuine licence)" },
  credit: { fa: "مصرفی / اعتباری", en: "Consumable / credit" },
  payg: { fa: "پرداخت به‌ازای مصرف", en: "Pay per use" },
} as const;

export const DELIVERY = {
  code: { fa: "ارسال کد فعال‌سازی", en: "Activation code" },
  license: { fa: "ارسال لایسنس", en: "Licence key" },
  own_account: { fa: "فعال‌سازی روی حساب خود مشتری", en: "Activation on the customer's own account" },
  panel: { fa: "تحویل از طریق پنل کاربری", en: "Delivered in your account panel" },
  download: { fa: "ارسال فایل دانلودی", en: "Downloadable file" },
  email: { fa: "تحویل از طریق ایمیل", en: "Delivered by email" },
  supplier: { fa: "فعال‌سازی توسط تأمین‌کننده مجاز", en: "Activated by an authorized supplier" },
} as const;

export type Validity = keyof typeof VALIDITY;
export type DeliveryMethod = keyof typeof DELIVERY;

export const DEFAULT_REFUND = {
  fa: "اگر محصول تحویل نشود یا کد از سمت فروشگاه/تأمین‌کننده نامعتبر باشد، درخواست بازپرداخت یا جایگزینی بررسی می‌شود. محصول فعال‌شده یا مصرف‌شده تابع همین شرایط اعلام‌شده و قوانین لازم‌الاجراست.",
  en: "If the item is not delivered or the code is invalid due to the store/supplier, a refund or replacement is reviewed. Activated or used items follow these stated terms and applicable law.",
};

/** Toman breakdown for USD-priced items: price × rate, plus a 20,000 toman per-dollar conversion fee. */
export function usdBreakdown(priceUsd: number, usdRate: number) {
  const base = Math.round(priceUsd * usdRate);
  const fee = Math.round(priceUsd * 20000);
  return { base, fee, tax: 0, total: base + fee };
}
