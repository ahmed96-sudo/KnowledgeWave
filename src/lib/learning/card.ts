import { z } from "zod";

export type CardBrand = "visa" | "mastercard" | "amex" | "other";

export const digitsOnly = (s: string) => s.replace(/\D/g, "");

export function detectBrand(number: string): CardBrand {
  const n = digitsOnly(number);
  if (/^4/.test(n)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(n)) return "mastercard";
  if (/^3[47]/.test(n)) return "amex";
  return "other";
}

/** Luhn checksum. */
export function luhnValid(number: string): boolean {
  const n = digitsOnly(number);
  if (n.length < 13 || n.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}

/** 4242424242424242 -> "4242 4242 4242 4242" (Amex: 4-6-5). */
export function formatCardNumber(input: string): string {
  const n = digitsOnly(input).slice(0, detectBrand(input) === "amex" ? 15 : 16);
  const groups = detectBrand(n) === "amex" ? [4, 6, 5] : [4, 4, 4, 4];
  const out: string[] = [];
  let i = 0;
  for (const g of groups) { if (i >= n.length) break; out.push(n.slice(i, i + g)); i += g; }
  return out.join(" ");
}

/** "1228" -> "12/28" */
export function formatExpiry(input: string): string {
  const d = digitsOnly(input).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function expiryValid(value: string, now = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  // Valid through the last day of the expiry month.
  return new Date(year, month, 0, 23, 59, 59) >= now;
}

export const CheckoutSchema = z.object({
  name: z.string().min(2, { message: "nameShort" }),
  email: z.email({ message: "invalidEmail" }),
  number: z.string().refine(luhnValid, { message: "cardInvalid" }),
  expiry: z.string().refine((v) => expiryValid(v), { message: "expiryInvalid" }),
  cvc: z.string().regex(/^\d{3,4}$/, { message: "cvcInvalid" }),
});
export type CheckoutInput = z.infer<typeof CheckoutSchema>;

/** Stripe-style test number that always gets declined, to demo the error path. */
export const DECLINE_TEST_NUMBER = "4000000000000002";
