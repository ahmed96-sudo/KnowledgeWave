"use client";

import { Lock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { BADGES } from "@/lib/learning/gamification";
import { pick } from "@/lib/format";
import { BadgeIcon } from "./badge-icon";
import { cn } from "@/lib/utils";
import type { UserData } from "@/lib/schemas";

export function BadgesGrid({ unlocked, compact }: { unlocked: UserData["badges"]; compact?: boolean }) {
  const t = useTranslations("dashboard.badges");
  const locale = useLocale();
  const earned = BADGES.filter((b) => unlocked[b.id]).length;
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card" aria-labelledby="badges-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="badges-title" className="font-bold">{t("title")}</h2>
        <span className="text-sm text-muted-foreground">{t("count", { earned, total: BADGES.length })}</span>
      </div>
      <ul className={cn("grid gap-3", compact ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-5")}>
        {BADGES.map((b) => {
          const on = !!unlocked[b.id];
          return (
            <li key={b.id} title={`${pick(b.name, locale)}: ${pick(b.description, locale)}`} className={cn("flex flex-col items-center gap-2 rounded-2xl p-3 text-center", on ? "bg-brand-soft" : "bg-muted/60")}>
              <span className={cn("relative grid size-11 place-items-center rounded-full", on ? "bg-primary text-primary-foreground" : "bg-border text-muted-foreground")}>
                <BadgeIcon name={b.icon} className="size-5" />
                {!on && <Lock className="absolute -end-1 -bottom-1 size-4 rounded-full bg-card p-0.5 text-muted-foreground" />}
              </span>
              <span className={cn("text-xs font-semibold leading-tight", !on && "text-muted-foreground")}>{pick(b.name, locale)}</span>
              <span className="sr-only">{on ? t("unlocked") : t("locked")}. {pick(b.description, locale)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
