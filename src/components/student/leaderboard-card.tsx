"use client";

import { Crown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { studentApi } from "@/lib/api/student";
import { formatNumber, pick } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function LeaderboardCard({ userId, name, weeklyXp }: { userId: string; name: string; weeklyXp: number }) {
  const t = useTranslations("dashboard.leaderboard");
  const locale = useLocale();
  const { data } = useQuery({ queryKey: ["leaderboard", userId, weeklyXp], queryFn: () => studentApi.getLeaderboard(userId, name) });

  // Show the top 5, plus the learner's own row if they are lower.
  const rows = data ? [...data.slice(0, 5), ...data.filter((r) => r.me && r.rank > 5)] : [];
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card" aria-labelledby="lb-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="lb-title" className="flex items-center gap-2 font-bold"><Crown className="size-4 text-warning" /> {t("title")}</h2>
        <span className="text-xs text-muted-foreground">{t("thisWeek")}</span>
      </div>
      <ol className="space-y-1.5">
        {!data && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
        {rows.map((r) => (
          <li key={r.id} aria-current={r.me ? "true" : undefined} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm", r.me && "bg-brand-soft font-semibold")}>
            <span className={cn("grid size-6 place-items-center rounded-full text-xs font-bold", r.rank === 1 ? "bg-warning text-warning-foreground" : "bg-muted text-muted-foreground")}>{formatNumber(r.rank, locale)}</span>
            <span className="flex-1 truncate">{r.me ? t("you") : pick(r.name, locale)}</span>
            <span className="tabular-nums text-muted-foreground">{formatNumber(r.xp, locale)} XP</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
