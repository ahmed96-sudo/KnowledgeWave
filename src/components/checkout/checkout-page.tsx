"use client";

import { useEffect } from "react";
import { CreditCard, Lock, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api";
import { packError, unpackError } from "@/lib/api/errors";
import { useIdempotencyKey } from "@/lib/api/use-idempotency-key";
import { useOnceAtATime } from "@/lib/hooks/use-once-at-a-time";
import { studentApi } from "@/lib/api/student";
import { useCoursesBySlugs } from "@/lib/api/hooks";
import { useAction } from "@/lib/api/student-hooks";
import { CheckoutSchema, detectBrand, formatCardNumber, formatExpiry, type CheckoutInput } from "@/lib/learning/card";
import { formatCurrency, formatPrice, pick } from "@/lib/format";
import { useCart } from "@/stores/cart";
import { useSession } from "@/stores/session";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { RequireUser } from "@/components/student/require-user";
import { CouponBox, Totals, useCartPricing } from "./order-summary";

const brandLabel = { visa: "Visa", mastercard: "Mastercard", amex: "American Express", other: "" } as const;

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label>{children}{error && <p id={`${id}-err`} role="alert" className="text-xs text-destructive">{error}</p>}</div>;
}

function CheckoutForm() {
  const t = useTranslations("checkout");
  const e = useTranslations("errors");
  const locale = useLocale();
  const router = useRouter();
  const user = useSession((s) => s.user);
  const { slugs, coupon, clear } = useCart();
  const couponCode = coupon?.code;
  const { data: courses } = useCoursesBySlugs(slugs);
  const pricing = useCartPricing((courses ?? []).map((c) => c.price));
  const pay = useAction(studentApi.checkout, { handled: true });
  // One key per checkout intention: stable across retries and double clicks, new when the cart or coupon changes.
  const idem = useIdempotencyKey();
  const once = useOnceAtATime();
  const intent = `${slugs.join(",")}|${couponCode ?? ""}`;
  useEffect(() => { idem.reset(); }, [intent, idem]);
  const enrollFree = useAction(studentApi.enroll, { handled: true });

  const { register, control, handleSubmit, getValues, setValue, setError, formState: { errors, isSubmitting } } = useForm<CheckoutInput>({
    resolver: zodResolver(CheckoutSchema),
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "", number: "", expiry: "", cvc: "" },
  });
  const brand = detectBrand(useWatch({ control, name: "number" }) ?? "");
  const free = !!courses && pricing.total === 0;

  if (slugs.length === 0) {
    return <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/courses" className={buttonVariants({ className: "rounded-full" })}>{t("browse")}</Link>} />;
  }

  // A second click while the first is running must not start another order (the key is the second line of defence).
  const onSubmit = once(async (v: CheckoutInput) => {
    try {
      if (free) {
        await enrollFree.run(slugs);
        clear();
        toast.success(t("enrolled"));
        router.push("/my-courses");
        return;
      }
      const { order } = await pay.run(slugs, v, couponCode, { idempotencyKey: idem.key() });
      idem.reset();
      clear();
      router.push(`/orders/${order.id}?new=1`);
    } catch (err) {
      // A definite answer (declined, invalid, ...) is stored for that key by the server, so the next attempt needs a new one.
      // Keep the key only when the outcome is unknown (network/5xx, still processing): re-sending it replays the stored result.
      if (!(err instanceof ApiError) || (err.code !== "internal" && err.code !== "requestInProgress")) idem.reset();
      setError("root", { message: packError(err) });
    }
  });

  const fillTest = (n: string) => { setValue("number", formatCardNumber(n), { shouldValidate: true }); setValue("expiry", "12/40", { shouldValidate: true }); setValue("cvc", "123", { shouldValidate: true }); };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      {/* Free carts have no card fields, so skip card validation and enroll directly. */}
      <form noValidate onSubmit={free ? (e) => { e.preventDefault(); void onSubmit(getValues()); } : handleSubmit(onSubmit)} className="space-y-6">
        <div role="note" className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-warning" />
          <div className="space-y-1.5">
            <p className="font-semibold">{t("demo.title")}</p>
            <p className="text-muted-foreground">{t("demo.body")}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => fillTest("4242424242424242")}>{t("demo.success")}</Button>
              <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={() => fillTest("4000000000000002")}>{t("demo.decline")}</Button>
            </div>
          </div>
        </div>

        {errors.root && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive-ink">{unpackError(e, errors.root.message ?? "generic")}</p>}

        <section className="space-y-5 rounded-3xl border bg-card p-6 shadow-card">
          <h2 className="font-bold">{t("contact")}</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="name" label={t("name")} error={errors.name && e(errors.name.message ?? "nameShort")}><Input id="name" autoComplete="cc-name" className="h-11" aria-invalid={!!errors.name} {...register("name")} /></Field>
            <Field id="email" label={t("email")} error={errors.email && e(errors.email.message ?? "invalidEmail")}><Input id="email" type="email" autoComplete="email" className="h-11" aria-invalid={!!errors.email} {...register("email")} /></Field>
          </div>
        </section>

        {!free && (
          <section className="space-y-5 rounded-3xl border bg-card p-6 shadow-card">
            <h2 className="flex items-center gap-2 font-bold"><CreditCard className="size-5 text-primary" /> {t("payment")}</h2>
            <Controller control={control} name="number" render={({ field }) => (
              <Field id="number" label={t("cardNumber")} error={errors.number && e(errors.number.message ?? "cardInvalid")}>
                <div className="relative">
                  <Input id="number" inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" dir="ltr" className="h-11 pe-28 text-start tabular-nums" aria-invalid={!!errors.number}
                    value={field.value} onChange={(ev) => field.onChange(formatCardNumber(ev.target.value))} onBlur={field.onBlur} ref={field.ref} />
                  {brand !== "other" && <span className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md bg-brand-soft px-2 py-0.5 text-xs font-bold text-primary">{brandLabel[brand]}</span>}
                </div>
              </Field>
            )} />
            <div className="grid grid-cols-2 gap-5">
              <Controller control={control} name="expiry" render={({ field }) => (
                <Field id="expiry" label={t("expiry")} error={errors.expiry && e(errors.expiry.message ?? "expiryInvalid")}>
                  <Input id="expiry" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" dir="ltr" className="h-11 text-start tabular-nums" aria-invalid={!!errors.expiry}
                    value={field.value} onChange={(ev) => field.onChange(formatExpiry(ev.target.value))} onBlur={field.onBlur} ref={field.ref} />
                </Field>
              )} />
              <Field id="cvc" label={t("cvc")} error={errors.cvc && e(errors.cvc.message ?? "cvcInvalid")}>
                <Input id="cvc" inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={4} dir="ltr" className="h-11 text-start tabular-nums" aria-invalid={!!errors.cvc} {...register("cvc")} />
              </Field>
            </div>
          </section>
        )}

        <Button type="submit" size="lg" className="h-12 w-full rounded-full text-base" disabled={isSubmitting || !courses}>
          <Lock /> {isSubmitting ? t("processing") : free ? t("enrollNow") : t("pay", { amount: formatCurrency(pricing.total, locale) })}
        </Button>
      </form>

      <aside className="h-fit space-y-5 rounded-3xl border bg-card p-6 shadow-card lg:sticky lg:top-24">
        <h2 className="font-bold">{t("summary.title")}</h2>
        <ul className="space-y-3">
          {!courses && slugs.map((s) => <Skeleton key={s} className="h-12" />)}
          {courses?.map((c) => (
            <li key={c.id} className="flex items-center gap-3 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.thumbnail} alt="" className="aspect-video w-16 rounded-lg object-cover" />
              <span className="line-clamp-2 min-w-0 flex-1 font-medium">{pick(c.title, locale)}</span>
              <span className="font-semibold">{formatPrice(c.price, locale) ?? t("summary.free")}</span>
            </li>
          ))}
        </ul>
        <CouponBox />
        <Totals subtotal={pricing.subtotal} discount={pricing.discount} total={pricing.total} couponCode={pricing.coupon?.code} />
      </aside>
    </div>
  );
}

export function CheckoutPage() {
  const t = useTranslations("checkout");
  return (
    <div className="container-page space-y-8 py-10">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <RequireUser><CheckoutForm /></RequireUser>
    </div>
  );
}
