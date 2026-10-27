"use client";

import { Star, Users, BookOpen } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useInstructor } from "@/lib/api/hooks";
import { formatNumber, pick } from "@/lib/format";
import { InstructorAvatar } from "@/components/shared/instructor-avatar";
import { CourseGrid } from "@/components/course/course-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export function InstructorProfile({ id }: { id: string }) {
  const t = useTranslations("instructors");
  const locale = useLocale();
  const { data, isPending, isError } = useInstructor(id);

  if (isError) return <div className="container-page py-20"><EmptyState title={t("notFound")} action={<Link href="/instructors" className="font-semibold text-primary hover:underline">{t("back")}</Link>} /></div>;
  if (isPending) return <div className="container-page space-y-6 py-12"><Skeleton className="h-40 rounded-3xl" /><CourseGrid loading /></div>;

  const { instructor: i, courses } = data;
  return (
    <>
      <div className="border-b bg-gradient-to-b from-brand-soft/60 to-transparent">
        <div className="container-page flex flex-col items-center gap-6 py-12 text-center sm:flex-row sm:text-start">
          <InstructorAvatar name={pick(i.name, "en")} className="size-28 text-4xl" />
          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{pick(i.name, locale)}</h1>
            <p className="font-medium text-primary">{pick(i.headline, locale)}</p>
            <p className="max-w-2xl text-muted-foreground">{pick(i.bio, locale)}</p>
            <p className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-muted-foreground sm:justify-start">
              <span className="inline-flex items-center gap-1.5"><Star className="size-4 fill-warning text-warning" />{formatNumber(i.rating, locale)}</span>
              <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{t("students", { count: formatNumber(i.students, locale) })}</span>
              <span className="inline-flex items-center gap-1.5"><BookOpen className="size-4" />{t("courses", { count: i.courses })}</span>
            </p>
          </div>
        </div>
      </div>
      <section className="container-page space-y-6 py-12">
        <h2 className="text-2xl font-bold">{t("theirCourses")}</h2>
        {courses.length ? <CourseGrid courses={courses} /> : <EmptyState title={t("noCourses")} />}
      </section>
    </>
  );
}
