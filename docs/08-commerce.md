# 08 · Cart, coupons and checkout

Routes: `/cart`, `/checkout` (in `(site)`); receipts at `/orders/[id]` (student area). Components: `src/components/checkout/`. There is **no payment gateway**: the card form is real UI with real validation, and the "payment" is simulated.

## Cart (`stores/cart.ts`, `checkout/cart-page.tsx`, `layout/mini-cart.tsx`)

- The cart is a Zustand store persisted to `localStorage` (`kw-cart`): `slugs[]` and the applied `coupon` code. It works for guests; signing in is required only at checkout (the checkout page is behind `RequireUser`, and the proxy sends guests to login with `next=/checkout`).
- The cart page lists each course (thumbnail, title, price, remove), the coupon box and the totals. Courses already owned are blocked from being added again on the course page.
- `mini-cart.tsx` shows the same list in the header dropdown.

## Coupons

`checkout/order-summary.tsx` holds three pieces shared by cart and checkout:

- `useCartPricing(prices)`: finds the active coupon (`findActiveCoupon` reads the coupon table) and calls `priceCart` from `lib/learning/coupons.ts`.
- `CouponBox`: apply/remove a coupon; an unknown or inactive code shows an inline error.
- `Totals`: subtotal, discount line, total ("Free" at 0).

Seeded coupons: **`WAVE10`** (10%) and **`STUDENT20`** (20%). Admins manage coupons in `/admin/coupons` (create, edit percent, activate/deactivate, delete/restore). Codes are case-insensitive (stored upper-case). Discounts are a percentage of the cart subtotal, rounded to cents.

## Checkout (`checkout/checkout-page.tsx`)

A react-hook-form + Zod form (`CheckoutSchema` in `lib/learning/card.ts`):

| Field | Rule |
| --- | --- |
| name | at least 2 characters |
| email | valid email |
| card number | Luhn checksum (`luhnValid`), 13–19 digits; formatted as you type (`4242 4242 4242 4242`, Amex 4-6-5); the brand (Visa, Mastercard, Amex) is detected and shown |
| expiry | `MM/YY`, valid through the last day of the month |
| CVC | 3 or 4 digits |

The page shows an order summary beside the form and a "demo, no real charge" notice.

On submit, `studentApi.checkout(userId, slugs, card, couponCode)`:

1. waits ~1.4 s (so the "processing" state is visible),
2. re-validates the card server-side style (`ApiError("cardInvalid")`),
3. **declines the test number `4000 0000 0000 0002`** (`ApiError("cardDeclined")`) so the error path can be demoed; the UI shows the error and lets the user retry,
4. re-prices the cart from the **server-side** course prices and coupon (never trusting the client's total),
5. creates the order (`A.placeOrder`: id `KW-…`, items, subtotal, discount, total, coupon, card brand, last four digits, status `paid`), enrolls the learner in every course (which removes them from the wishlist) and notifies them,
6. returns `{ order, effects }`.

The test card that succeeds is **`4242 4242 4242 4242`** (any future expiry, any CVC).

**Free carts** (total 0) skip card validation and simply enroll (`studentApi.enroll`); the card fields are hidden. This was a bug fixed during testing: the hidden fields used to fail validation silently.

After success the cart is cleared and the user lands on the receipt (`OrderReceipt`) with a success message.

## Refunds

Only admins (`/admin/orders`). A refund sets the order's `status` to `refunded` and removes the enrollment it granted, unless another paid order still covers that course. It is audited and revertible.

## Currency

USD only. `formatCurrency` / `formatPrice` in `lib/format.ts`; free courses display "Free".

## What the real backend must own

- The price calculation and the final total (the client total is display-only).
- Coupon validation (`POST /coupons/validate` or as part of checkout), including per-coupon rules if added later.
- Order creation and enrollment as **one transaction**.
- The payment itself: with no gateway, simulate success for the test card and decline `4000000000000002`; with a gateway (e.g. Stripe), the card fields move to the gateway's hosted elements and the backend never sees card numbers.
- Never store the full card number or CVC. Only brand and last four digits are kept on the order.
