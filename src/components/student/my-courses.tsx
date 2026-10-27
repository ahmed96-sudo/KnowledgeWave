"use client";

import { useState } from "react";
import { Award, ClipboardCheck, PlayCircle, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCoursesBySlugs } from "@/lib/api/hooks";
import { useUserData } from "@/lib/api/student-hooks";
import { courseProgress } from "@/lib/learning/progress";
import { pick } from "@/lib/format";
import type { Course, UserData } from "@/lib/schemas";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { ReviewDialog } from "./review-dialog";

function Row({ course, data, onReview }: { course: Course; data: UserData; onReview: (c: Course) => void }) {
  const t = useTranslations("myCourses");
  const locale = useLocale();
  const p = courseProgress(course, data);
  const cert = data.certificates.find((c) => c.courseSlug === course.slug);
  const passed = data.quizAttempts.some((q) => q.courseSlug === course.slug && q.passed);
  const reviewed = data.reviews[course.slug];

  return (
    <article className="flex flex-col gap-4 rounded-3xl border bg-card p-4 shadow-card sm:flex-row">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={course.thumbnail} alt="" loading="lazy" className="aspect-video w-full rounded-2xl object-cover sm:w-56" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="font-bold leading-snug"><Link href={`/courses/${course.slug}`} className="hover:text-primary">{pick(course.title, locale)}</Link></h2>
          {p.complete && <span className="rounded-full bg-success/15 px-2.5 py-1 text-xs font-bold text-success-ink">{t("completed")}</span>}
        </div>
        <div className="space-y-1.5">
          <Progress value={p.percent} aria-label={t("progress", { percent: p.percent })} />
          <p className="text-xs text-muted-foreground">{t("lessonsDone", { done: p.done, total: p.total })} · {p.percent}%</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          <Link href={`/learn/${course.slug}/${p.resumeLessonId}`} className={buttonVariants({ size: "sm", className: "h-9 rounded-full px-4" })}><PlayCircle /> {p.done === 0 ? t("start") : p.complete ? t("rewatch") : t("continue")}</Link>
          {p.complete && !passed && <Link href={`/learn/${course.slug}/quiz`} className={buttonVariants({ variant: "outline", size: "sm", className: "h-9 rounded-full px-4" })}><ClipboardCheck /> {t("quiz")}</Link>}
          {cert && <Link href={`/certificates/${cert.id}`} className={buttonVariants({ variant: "outline", size: "sm", className: "h-9 rounded-full px-4" })}><Award /> {t("certificate")}</Link>}
          {p.complete && <Button variant="ghost" size="sm" className="h-9 rounded-full px-4" onClick={() => onReview(course)}><Star className={reviewed ? "fill-warning text-warning" : ""} /> {reviewed ? t("editReview") : t("review")}</Button>}
        </div>
      </div>
    </article>
  );
}

export function MyCourses() {
  const t = useTranslations("myCourses");
  const { data } = useUserData();
  const slugs = data?.enrollments.map((e) => e.slug) ?? [];
  const { data: courses, isPending } = useCoursesBySlugs(slugs);
  const [reviewing, setReviewing] = useState<Course | null>(null);
  const locale = useLocale();

  if (!data || (slugs.length > 0 && isPending)) return <div className="space-y-4"><Skeleton className="h-10 w-64" />{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-3xl" />)}</div>;

  const all = (courses ?? []).map((c) => ({ c, p: courseProgress(c, data) }));
  const tabs = [
    { key: "all", items: all },
    { key: "inProgress", items: all.filter((x) => !x.p.complete) },
    { key: "completed", items: all.filter((x) => x.p.complete) },
  ] as const;

  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      {slugs.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/courses" className={buttonVariants({ className: "rounded-full" })}>{t("browse")}</Link>} />
      ) : (
        <Tabs defaultValue="all">
          <TabsList className="h-10 rounded-full p-1">
            {tabs.map((tab) => <TabsTrigger key={tab.key} value={tab.key} className="rounded-full px-4">{t(`tabs.${tab.key}`)} ({tab.items.length})</TabsTrigger>)}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="space-y-4 pt-4">
              {tab.items.length === 0 ? <EmptyState title={t(`empty.${tab.key}`)} /> : tab.items.map(({ c }) => <Row key={c.id} course={c} data={data} onReview={setReviewing} />)}
            </TabsContent>
          ))}
        </Tabs>
      )}
      {reviewing && <ReviewDialog open onOpenChange={(o) => !o && setReviewing(null)} slug={reviewing.slug} title={pick(reviewing.title, locale)} existing={data.reviews[reviewing.slug]} />}
    </div>
  );
}
