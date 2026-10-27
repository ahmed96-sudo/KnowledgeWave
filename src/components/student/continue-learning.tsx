"use client";

import { ArrowRight, PlayCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCoursesBySlugs } from "@/lib/api/hooks";
import { courseProgress } from "@/lib/learning/progress";
import { pick } from "@/lib/format";
import type { UserData } from "@/lib/schemas";
import { Progress } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function ContinueLearning({ data }: { data: UserData }) {
  const t = useTranslations("dashboard.continue");
  const locale = useLocale();
  const slugs = data.enrollments.map((e) => e.slug);
  const { data: courses } = useCoursesBySlugs(slugs);

  const inProgress = (courses ?? [])
    .map((c) => ({ c, p: courseProgress(c, data) }))
    .filter((x) => !x.p.complete)
    .sort((a, b) => b.p.percent - a.p.percent)
    .slice(0, 3);

  return (
    <section aria-labelledby="continue-title" className="space-y-4">
      <div className="flex items-end justify-between">
        <h2 id="continue-title" className="text-xl font-bold">{t("title")}</h2>
        <Link href="/my-courses" className="text-sm font-semibold text-primary hover:underline">{t("all")}</Link>
      </div>
      {slugs.length > 0 && !courses && <Skeleton className="h-32 rounded-3xl" />}
      {courses && inProgress.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card/60 p-10 text-center">
          <PlayCircle className="size-8 text-primary" />
          <p className="font-semibold">{t("emptyTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("emptyBody")}</p>
          <Link href="/courses" className={buttonVariants({ className: "rounded-full" })}>{t("browse")}</Link>
        </div>
      )}
      {slugs.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card/60 p-10 text-center">
          <PlayCircle className="size-8 text-primary" />
          <p className="font-semibold">{t("noneTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("noneBody")}</p>
          <Link href="/courses" className={buttonVariants({ className: "rounded-full" })}>{t("browse")}</Link>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-1">
        {inProgress.map(({ c, p }) => (
          <article key={c.id} className="flex flex-col gap-4 rounded-3xl border bg-card p-4 shadow-card sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.thumbnail} alt="" className="aspect-video w-full rounded-2xl object-cover sm:w-52" />
            <div className="min-w-0 flex-1 space-y-3">
              <h3 className="line-clamp-1 font-bold">{pick(c.title, locale)}</h3>
              <Progress value={p.percent} aria-label={t("progress", { percent: p.percent })} />
              <p className="text-xs text-muted-foreground">{t("lessonsDone", { done: p.done, total: p.total })}</p>
            </div>
            <Link href={`/learn/${c.slug}/${p.resumeLessonId}`} className={buttonVariants({ className: "h-10 rounded-full px-5" })}>
              {t("resume")} <ArrowRight className="rtl-flip" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
