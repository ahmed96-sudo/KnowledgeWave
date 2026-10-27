"use client";

import { ShoppingBag, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useCoursesBySlugs } from "@/lib/api/hooks";
import { formatPrice, pick } from "@/lib/format";
import { useCart } from "@/stores/cart";
import { useSession } from "@/stores/session";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { CouponBox, Totals, useCartPricing } from "./order-summary";

export function CartPage() {
  const t = useTranslations("cart");
  const locale = useLocale();
  const router = useRouter();
  const { slugs, remove } = useCart();
  const user = useSession((s) => s.user);
  const { data: courses, isPending } = useCoursesBySlugs(slugs);
  const pricing = useCartPricing((courses ?? []).map((c) => c.price));

  return (
    <div className="container-page space-y-8 py-10">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("pageTitle")}</h1><p className="mt-1 text-muted-foreground">{t("pageSubtitle", { count: slugs.length })}</p></header>
      {slugs.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("empty")} action={<Link href="/courses" className={buttonVariants({ className: "rounded-full" })}><ShoppingBag /> {t("browse")}</Link>} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <ul className="space-y-4">
            {isPending && slugs.map((s) => <Skeleton key={s} className="h-28 rounded-3xl" />)}
            {courses?.map((c) => (
              <li key={c.id} className="flex gap-4 rounded-3xl border bg-card p-4 shadow-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.thumbnail} alt="" className="aspect-video w-32 shrink-0 rounded-2xl object-cover sm:w-44" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/courses/${c.slug}`} className="line-clamp-2 font-bold hover:text-primary">{pick(c.title, locale)}</Link>
                  <p className="mt-1 text-sm text-muted-foreground">{c.credit.channel}</p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="text-lg font-extrabold text-primary">{formatPrice(c.price, locale) ?? t("free")}</span>
                    <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground" onClick={() => remove(c.slug)}><Trash2 /> {t("remove")}</Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-fit space-y-5 rounded-3xl border bg-card p-6 shadow-card lg:sticky lg:top-24">
            <CouponBox />
            <Totals subtotal={pricing.subtotal} discount={pricing.discount} total={pricing.total} couponCode={pricing.coupon?.code} />
            <Button size="lg" className="h-12 w-full rounded-full text-base" disabled={!courses} onClick={() => router.push(user ? "/checkout" : "/login?next=%2Fcheckout")}>{user ? t("checkout") : t("loginToCheckout")}</Button>
          </aside>
        </div>
      )}
    </div>
  );
}
