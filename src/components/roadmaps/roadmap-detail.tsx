"use client";

import { ArrowRight, Clock, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRoadmap } from "@/lib/api/hooks";
import { formatNumber, formatPrice, pick } from "@/lib/format";
import { totalMinutes } from "@/lib/catalog";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { CategoryIcon } from "@/components/shared/category-icon";

export function RoadmapDetail({ slug }: { slug: string }) {
  const t = useTranslations("roadmaps");
  const c = useTranslations("course");
  const locale = useLocale();
  const { data, isPending, isError } = useRoadmap(slug);

  if (isError) return <div className="container-page py-20"><EmptyState title={t("notFound")} /></div>;
  if (isPending) return <div className="container-page space-y-4 py-12"><Skeleton className="h-32 rounded-3xl" /><Skeleton className="h-40 rounded-3xl" /><Skeleton className="h-40 rounded-3xl" /></div>;

  const { roadmap, courses } = data;
  const hours = Math.round(courses.reduce((n, x) => n + totalMinutes(x), 0) / 60);
  return (
    <>
      <div className="border-b bg-gradient-to-b from-brand-soft/60 to-transparent">
        <div className="container-page flex flex-col gap-6 py-12 sm:flex-row sm:items-center">
          <span className="grid size-20 shrink-0 place-items-center rounded-3xl bg-primary text-primary-foreground"><CategoryIcon name={roadmap.icon} className="size-9" /></span>
          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{pick(roadmap.title, locale)}</h1>
            <p className="max-w-2xl text-muted-foreground sm:text-lg">{pick(roadmap.description, locale)}</p>
            <p className="flex gap-5 text-sm text-muted-foreground">
              <span>{t("steps", { count: courses.length })}</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="size-4" />{t("hours", { count: hours })}</span>
            </p>
          </div>
        </div>
      </div>

      <ol className="container-page relative max-w-3xl space-y-6 py-12">
        <span aria-hidden className="absolute inset-y-16 start-[2.4rem] hidden w-px bg-border sm:block" />
        {courses.map((course, idx) => (
          <li key={course.id} className="relative flex gap-5">
            <span className="z-10 grid size-11 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground ring-8 ring-background sm:size-12">{formatNumber(idx + 1, locale)}</span>
            <Link href={`/courses/${course.slug}`} className="group flex flex-1 flex-col gap-3 rounded-3xl border bg-card p-4 shadow-card transition hover:border-primary/30 hover:shadow-lg sm:flex-row sm:p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={course.thumbnail} alt="" loading="lazy" className="aspect-video w-full rounded-2xl object-cover sm:w-44" />
              <div className="flex flex-1 flex-col gap-2">
                <h2 className="font-bold group-hover:text-primary">{pick(course.title, locale)}</h2>
                <p className="line-clamp-2 text-sm text-muted-foreground">{pick(course.subtitle, locale)}</p>
                <p className="mt-auto flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Star className="size-4 fill-warning text-warning" />{formatNumber(course.rating, locale)}</span>
                  <span>{c("hoursShort", { count: Math.max(1, Math.round(totalMinutes(course) / 60)) })}</span>
                  <span className="ms-auto font-bold text-primary">{formatPrice(course.price, locale) ?? c("free")}</span>
                </p>
              </div>
            </Link>
          </li>
        ))}
        <li className="ps-16">
          <Link href={`/courses/${courses[0].slug}`} className={buttonVariants({ size: "lg", className: "h-12 rounded-full px-7 text-base" })}>{t("start")} <ArrowRight className="rtl-flip" /></Link>
        </li>
      </ol>
    </>
  );
}
