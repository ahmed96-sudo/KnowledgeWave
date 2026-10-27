export type Coupon = { code: string; percent: number };

export const COUPONS: Coupon[] = [
  { code: "WAVE10", percent: 10 },
  { code: "STUDENT20", percent: 20 },
];

export const findCoupon = (code: string, list: Coupon[] = COUPONS) => list.find((c) => c.code === code.trim().toUpperCase());

/** Amounts in USD; discount is rounded to cents. */
export function priceCart(prices: number[], coupon?: Coupon) {
  const subtotal = Math.round(prices.reduce((a, b) => a + b, 0) * 100) / 100;
  const discount = coupon ? Math.round(subtotal * coupon.percent) / 100 : 0;
  return { subtotal, discount, total: Math.round((subtotal - discount) * 100) / 100 };
}
