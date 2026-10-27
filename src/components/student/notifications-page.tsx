"use client";

import { Award, Bell, BookOpen, CheckCheck, Receipt, Sparkles, Zap } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { studentApi } from "@/lib/api/student";
import { useAction, useUserData } from "@/lib/api/student-hooks";
import { formatDate, pick } from "@/lib/format";
import type { Notification } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const icons = { xp: Zap, badge: Award, order: Receipt, certificate: Award, course: BookOpen, system: Sparkles } as const;

export const NotificationIcon = ({ kind, className }: { kind: Notification["kind"]; className?: string }) => {
  const Icon = icons[kind] ?? Bell;
  return <Icon className={className} />;
};

export function NotificationsPage() {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const { data } = useUserData();
  const markRead = useAction(studentApi.markNotificationsRead);
  const unread = data?.notifications.filter((n) => !n.read).length ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("unread", { count: unread })}</p></div>
        <Button variant="outline" className="rounded-full" disabled={unread === 0} onClick={() => markRead.run(undefined)}><CheckCheck /> {t("markAll")}</Button>
      </header>
      {!data && <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>}
      {data && data.notifications.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
      <ul className="space-y-3">
        {data?.notifications.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => !n.read && markRead.run([n.id])} className={cn("flex w-full items-start gap-4 rounded-2xl border bg-card p-4 text-start shadow-sm transition hover:shadow-card", !n.read && "border-primary/30 bg-brand-soft/60")}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary"><NotificationIcon kind={n.kind} className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-semibold">{pick(n.title, locale)}{!n.read && <span className="size-2 rounded-full bg-primary" aria-label={t("new")} />}</span>
                <span className="block text-sm text-muted-foreground">{pick(n.body, locale)}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{formatDate(n.at, locale)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
