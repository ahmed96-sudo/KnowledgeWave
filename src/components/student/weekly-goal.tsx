"use client";

import { Target } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatNumber } from "@/lib/format";

/** Progress ring for "lessons completed this week". */
export function WeeklyGoal({ done, goal }: { done: number; goal: number }) {
  const t = useTranslations("dashboard.goal");
  const locale = useLocale();
  const pct = Math.min(1, done / goal);
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="flex h-fit flex-col rounded-3xl border bg-card p-5 shadow-card">
      <h2 className="flex items-center gap-2 font-bold"><Target className="size-4 text-primary" /> {t("title")}</h2>
      <div className="relative mx-auto my-4 size-36" role="img" aria-label={t("aria", { done, goal })}>
        <svg viewBox="0 0 120 120" className="size-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-muted" />
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary transition-[stroke-dashoffset] duration-700"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-3xl font-extrabold" dir="ltr">{formatNumber(done, locale)}<span className="text-lg font-semibold text-muted-foreground">/{formatNumber(goal, locale)}</span></p>
            <p className="text-xs text-muted-foreground">{t("lessons")}</p>
          </div>
        </div>
      </div>
      <p className="mt-auto text-center text-sm text-muted-foreground">{done >= goal ? t("reached") : t("remaining", { count: goal - done })}</p>
    </div>
  );
}
