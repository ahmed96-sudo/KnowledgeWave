"use client";

import { Star, Users, BookOpen } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useInstructors } from "@/lib/api/hooks";
import { formatNumber, pick } from "@/lib/format";
import { InstructorAvatar } from "@/components/shared/instructor-avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export function InstructorsList() {
  const t = useTranslations("instructors");
  const locale = useLocale();
  const { data } = useInstructors();
  return (
    <div className="container-page grid gap-6 py-12 sm:grid-cols-2 lg:grid-cols-3">
      {!data && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56 rounded-3xl" />)}
      {data?.length === 0 && <div className="col-span-full"><EmptyState title={t("emptyTitle")} description={t("emptyBody")} /></div>}
      {data?.map((i) => (
        <Link key={i.id} href={`/instructors/${i.id}`} className="group flex flex-col items-center gap-3 rounded-3xl border bg-card p-6 text-center shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lg">
          <InstructorAvatar name={pick(i.name, "en")} className="size-20 text-2xl" />
          <div>
            <h2 className="text-lg font-bold group-hover:text-primary">{pick(i.name, locale)}</h2>
            <p className="text-sm text-muted-foreground">{pick(i.headline, locale)}</p>
          </div>
          <p className="mt-auto flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1"><Star className="size-4 fill-warning text-warning" />{formatNumber(i.rating, locale)}</span>
            <span className="inline-flex items-center gap-1"><Users className="size-4" />{formatNumber(i.students, locale, true)}</span>
            <span className="inline-flex items-center gap-1"><BookOpen className="size-4" />{t("courses", { count: i.courses })}</span>
          </p>
        </Link>
      ))}
    </div>
  );
}
