/** Convert Persian/Arabic digits to ASCII and strip spaces/dashes. */
export function normalizeDigits(v: string) {
  return v
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s-]/g, "");
}

/** Iranian national ID (کد ملی) checksum. Mirrors public.valid_national_id in the database. */
export function isValidNationalId(raw: string) {
  const v = normalizeDigits(raw);
  if (!/^\d{10}$/.test(v) || /^(\d)\1{9}$/.test(v)) return false;
  let s = 0;
  for (let i = 0; i < 9; i++) s += Number(v[i]) * (10 - i);
  s %= 11;
  const c = Number(v[9]);
  return s < 2 ? c === s : c === 11 - s;
}

/** 16-digit bank card, Luhn checksum. Mirrors public.valid_card. */
export function isValidCard(raw: string) {
  const v = normalizeDigits(raw);
  if (!/^\d{16}$/.test(v)) return false;
  let s = 0;
  for (let i = 0; i < 16; i++) {
    let d = Number(v[15 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    s += d;
  }
  return s % 10 === 0;
}

export function isValidMobile(raw: string) {
  return /^09\d{9}$/.test(normalizeDigits(raw));
}
