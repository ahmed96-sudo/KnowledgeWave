"use client";

import { useState } from "react";
import { Eye, EyeOff, Undo2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { adminApi } from "@/lib/api/admin";
import { useAdminCourses, useAdminOrders, useAdminReviews } from "@/lib/api/admin-hooks";
import { useCatalogAction } from "@/lib/api/instructor-hooks";
import { newKey } from "@/lib/api/use-idempotency-key";
import { useOnceAtATime } from "@/lib/hooks/use-once-at-a-time";
import { isHttpMode } from "@/lib/api";
import { formatCurrency, formatDate, pick } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { RatingStars } from "@/components/course/rating-stars";
import { cn } from "@/lib/utils";

export function AdminOrders() {
  const t = useTranslations("admin.orders");
  const locale = useLocale();
  const { data } = useAdminOrders();
  const refund = useCatalogAction(adminApi.refundOrder);
  // One refund at a time (a second click would answer `invalid`, already refunded).
  const once = useOnceAtATime();
  const refundOnce = once(async (userId: string, orderId: string) => {
    await refund.run(userId, orderId, { idempotencyKey: newKey() });
    toast.success(t("toast.refunded"));
  });
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      {!data && <Skeleton className="h-48 rounded-3xl" />}
      {data?.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
      {!!data?.length && (
        <div className="relative overflow-x-auto rounded-3xl border bg-card shadow-card">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="border-b bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground"><tr>{(["order", "customer", "items", "total", "status"] as const).map((k) => <th key={k} className="px-5 py-3 text-start font-semibold">{t(`cols.${k}`)}</th>)}<th className="px-5 py-3" /></tr></thead>
            <tbody className="divide-y">
              {data.map((o) => (
                <tr key={o.id} data-testid="order-row">
                  <td className="px-5 py-3"><span className="block font-semibold" dir="ltr">{o.id}</span><span className="text-xs text-muted-foreground">{formatDate(o.createdAt, locale)}</span></td>
                  <td className="px-5 py-3">{o.userName}</td>
                  <td className="max-w-56 truncate px-5 py-3">{o.items.map((i) => pick(i.title, locale)).join(", ")}</td>
                  <td className="px-5 py-3 font-semibold">{formatCurrency(o.total, locale)}</td>
                  <td className="px-5 py-3"><Badge className={cn("rounded-md", o.status === "paid" ? "bg-success/15 text-success-ink" : "bg-muted text-muted-foreground")}>{t(`status.${o.status}`)}</Badge></td>
                  <td className="px-5 py-3 text-end">{o.status === "paid" && <Button size="sm" variant="outline" className="rounded-full" onClick={() => refundOnce(o.userId, o.id)}><Undo2 /> {t("refund")}</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminReviews() {
  const t = useTranslations("admin.reviews");
  const locale = useLocale();
  const { data } = useAdminReviews();
  const hide = useCatalogAction(adminApi.setReviewHidden);
  const [tab, setTab] = useState<"all" | "hidden">("all");
  const courses = useAdminCourses().data ?? [];
  const shown = (data ?? []).filter((r) => (tab === "hidden" ? r.hidden : true)).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p>{isHttpMode && <p className="mt-1 text-xs text-muted-foreground">{t("hideNote")}</p>}</header>
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}><TabsList className="h-10 rounded-full p-1">{(["all", "hidden"] as const).map((k) => <TabsTrigger key={k} value={k} className="rounded-full px-4">{t(`tabs.${k}`)}</TabsTrigger>)}</TabsList></Tabs>
      {!data && <Skeleton className="h-48 rounded-3xl" />}
      {data && shown.length === 0 && <EmptyState title={t("emptyTitle")} />}
      <ul className="space-y-3">
        {shown.slice(0, 60).map((r) => (
          <li key={r.id} className={cn("flex flex-wrap items-start justify-between gap-3 rounded-3xl border bg-card p-4 shadow-card", r.hidden && "bg-muted/40")} data-testid="review-row">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold text-primary">{pick(courses.find((c) => c.slug === r.slug)?.title ?? { en: r.slug, ar: r.slug }, locale)}</p>
              <p className="flex items-center gap-2 text-sm"><span className="font-semibold">{pick(r.author, locale)}</span><RatingStars value={r.rating} className="size-3.5" /><span className="text-xs text-muted-foreground">{formatDate(r.date, locale)}</span>{r.hidden && <Badge variant="secondary" className="rounded-md">{t("hidden")}</Badge>}</p>
              <p className="text-sm text-muted-foreground">{pick(r.comment, locale)}</p>
            </div>
            <Button size="sm" variant="outline" className="rounded-full" onClick={async () => { await hide.run(r.id, !r.hidden); toast.success(t(r.hidden ? "toast.restored" : "toast.hidden")); }}>{r.hidden ? <Eye /> : <EyeOff />} {r.hidden ? t("restore") : t("hide")}</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
