"use client";

import { Tag, X } from "lucide-react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { priceCart } from "@/lib/learning/coupons";
import { api, ApiError } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { useCart } from "@/stores/cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Coupon box + totals, shared by the cart and checkout pages. */
export function useCartPricing(prices: number[]) {
  const coupon = useCart((s) => s.coupon) ?? undefined;
  return { coupon, ...priceCart(prices, coupon) };
}

export function CouponBox() {
  const t = useTranslations("checkout.coupon");
  const { coupon, setCoupon } = useCart();
  const [code, setCode] = useState("");
  const [error, setError] = useState<"invalid" | "failed" | false>(false);
  const [checking, setChecking] = useState(false);
  const applied = coupon ?? undefined;

  const apply = async () => {
    setChecking(true);
    try {
      setCoupon(await api.validateCoupon(code));
      setError(false);
      setCode("");
    } catch (err) {
      setError(err instanceof ApiError && err.code === "notFound" ? "invalid" : "failed"); // anything else (rate limit, network) is not "wrong code"
    } finally {
      setChecking(false);
    }
  };

  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-success/10 px-3 py-2.5 text-sm">
        <span className="flex items-center gap-2 font-semibold text-success-ink"><Tag className="size-4" /> {t("applied", { code: applied.code, percent: applied.percent })}</span>
        <button type="button" onClick={() => setCoupon(null)} aria-label={t("remove")} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (code.trim() && !checking) void apply(); }} className="space-y-1.5">
      <div className="flex gap-2">
        <Input value={code} onChange={(e) => { setCode(e.target.value); setError(false); }} placeholder={t("placeholder")} aria-label={t("label")} aria-invalid={!!error} className="h-10 uppercase" />
        <Button type="submit" variant="outline" className="h-10 rounded-full px-5" disabled={!code.trim() || checking}>{t("apply")}</Button>
      </div>
      {error ? <p role="alert" className="text-xs text-destructive">{t(error)}</p> : <p className="text-xs text-muted-foreground">{t("hint")}</p>}
    </form>
  );
}

export function Totals({ subtotal, discount, total, couponCode }: { subtotal: number; discount: number; total: number; couponCode?: string }) {
  const t = useTranslations("checkout.summary");
  const locale = useLocale();
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-muted-foreground">{t("subtotal")}</dt><dd>{formatCurrency(subtotal, locale)}</dd></div>
      {discount > 0 && <div className="flex justify-between text-success-ink"><dt>{t("discount", { code: couponCode ?? "" })}</dt><dd>−{formatCurrency(discount, locale)}</dd></div>}
      <div className="flex justify-between border-t pt-3 text-lg font-extrabold"><dt>{t("total")}</dt><dd className="text-primary">{total === 0 ? t("free") : formatCurrency(total, locale)}</dd></div>
    </dl>
  );
}
