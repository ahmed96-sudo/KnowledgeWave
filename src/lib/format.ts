/** Locale-aware formatters. Currency is USD for now. */
export const formatPrice = (price: number, locale: string) =>
  price === 0
    ? null
    : new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { style: "currency", currency: "USD" }).format(price);

/** Like formatPrice but always returns text ($0.00 for free). */
export const formatMoney = (price: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { style: "currency", currency: "USD", maximumFractionDigits: price % 1 ? 2 : 0 }).format(price);

/** Money for receipts and totals: always two decimals so amounts line up ($3.00, not $3). */
export const formatCurrency = (amount: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { style: "currency", currency: "USD" }).format(amount);

export const formatNumber = (n: number, locale: string, compact = false) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", compact ? { notation: "compact", maximumFractionDigits: 1 } : {}).format(n);

export const formatDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { year: "numeric", month: "short", day: "numeric" }).format(new Date(iso));

/** 7260 -> "2h 1m" (en) / "2 س 1 د" (ar via parts passed in). */
export function durationParts(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return { h, m };
}

export const pick = <T extends { en: string; ar: string }>(value: T, locale: string) =>
  locale === "ar" ? value.ar : value.en;
