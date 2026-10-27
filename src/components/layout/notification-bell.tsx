"use client";

import { Bell } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useUserData } from "@/lib/api/student-hooks";
import { pick } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NotificationIcon } from "@/components/student/notifications-page";

/** Header bell with the latest notifications (signed-in users only). */
export function NotificationBell() {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const { data, user } = useUserData();
  if (!user) return null;
  const unread = data?.notifications.filter((n) => !n.read).length ?? 0;
  const latest = data?.notifications.slice(0, 4) ?? [];
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label={t("bell", { count: unread })} />}>
        <Bell className="size-[1.15rem]" />
        {unread > 0 && <span className="absolute end-1 top-1 size-2.5 rounded-full bg-destructive ring-2 ring-background" />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3 text-sm font-bold">{t("title")}</div>
        <ul className="max-h-72 divide-y overflow-y-auto">
          {latest.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">{t("emptyTitle")}</li>}
          {latest.map((n) => (
            <li key={n.id} className="flex gap-3 px-4 py-3">
              <NotificationIcon kind={n.kind} className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="min-w-0 text-sm"><p className={n.read ? "" : "font-semibold"}>{pick(n.title, locale)}</p><p className="line-clamp-2 text-xs text-muted-foreground">{pick(n.body, locale)}</p></div>
            </li>
          ))}
        </ul>
        <Link href="/notifications" className="block border-t px-4 py-3 text-center text-sm font-semibold text-primary hover:bg-muted">{t("viewAll")}</Link>
      </PopoverContent>
    </Popover>
  );
}
