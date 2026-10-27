"use client";

import { CheckCircle2, CreditCard, Printer, Receipt } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useUserData } from "@/lib/api/student-hooks";
import { formatCurrency, formatDate, pick } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export function OrdersList() {
  const t = useTranslations("orders");
  const locale = useLocale();
  const { data } = useUserData();
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      {!data && <Skeleton className="h-40 rounded-3xl" />}
      {data && data.orders.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/courses" className={buttonVariants({ className: "rounded-full" })}>{t("browse")}</Link>} />}
      <ul className="space-y-3">
        {data?.orders.map((o) => (
          <li key={o.id}>
            <Link href={`/orders/${o.id}`} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 shadow-sm transition hover:shadow-card">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-primary"><Receipt className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold" dir="ltr">{o.id}</span>
                <span className="block text-sm text-muted-foreground">{formatDate(o.createdAt, locale)} · {t("items", { count: o.items.length })}</span>
              </span>
              <span className="text-end"><span className="block font-bold text-primary">{formatCurrency(o.total, locale)}</span><span className="text-xs font-semibold text-success-ink">{t("paid")}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OrderReceipt({ id, justPlaced }: { id: string; justPlaced?: boolean }) {
  const t = useTranslations("orders");
  const locale = useLocale();
  const { data } = useUserData();
  if (!data) return <Skeleton className="h-96 rounded-3xl" />;
  const o = data.orders.find((x) => x.id === id);
  if (!o) return <EmptyState title={t("notFound")} action={<Link href="/orders" className="font-semibold text-primary hover:underline">{t("back")}</Link>} />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {justPlaced && (
        <div role="status" className="flex items-start gap-4 rounded-3xl border border-success/30 bg-success/10 p-5 print:hidden">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success-ink" />
          <div><p className="font-bold">{t("success.title")}</p><p className="text-sm text-muted-foreground">{t("success.body")}</p>
            <Link href="/my-courses" className={buttonVariants({ size: "sm", className: "mt-3 h-9 rounded-full px-4" })}>{t("success.cta")}</Link></div>
        </div>
      )}
      <article className="space-y-6 rounded-3xl border bg-card p-6 shadow-card sm:p-8 print:border-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4">
          <div><h1 className="text-2xl font-extrabold">{t("receipt")}</h1><p className="text-sm text-muted-foreground" dir="ltr">{o.id}</p></div>
          <Button variant="outline" size="sm" className="rounded-full print:hidden" onClick={() => window.print()}><Printer /> {t("print")}</Button>
        </div>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">{t("date")}</dt><dd className="font-semibold">{formatDate(o.createdAt, locale)}</dd></div>
          <div><dt className="text-muted-foreground">{t("payment")}</dt><dd className="flex items-center gap-2 font-semibold"><CreditCard className="size-4" /> <span className="capitalize">{o.cardBrand}</span> •••• {o.cardLast4}</dd></div>
        </dl>
        <ul className="divide-y rounded-2xl border">
          {o.items.map((i) => (
            <li key={i.slug} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <Link href={`/courses/${i.slug}`} className="font-medium hover:text-primary">{pick(i.title, locale)}</Link>
              <span className="font-semibold">{i.price === 0 ? t("free") : formatCurrency(i.price, locale)}</span>
            </li>
          ))}
        </ul>
        <dl className="ms-auto max-w-xs space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">{t("subtotal")}</dt><dd>{formatCurrency(o.subtotal, locale)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-success-ink"><dt>{t("discount", { code: o.coupon ?? "" })}</dt><dd>−{formatCurrency(o.discount, locale)}</dd></div>}
          <div className="flex justify-between border-t pt-2 text-base font-extrabold"><dt>{t("total")}</dt><dd className="text-primary">{formatCurrency(o.total, locale)}</dd></div>
        </dl>
        <p className="text-xs text-muted-foreground">{t("demoNote")}</p>
      </article>
    </div>
  );
}
