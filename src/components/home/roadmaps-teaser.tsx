"use client";

import { ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRoadmaps } from "@/lib/api/hooks";
import { pick } from "@/lib/format";
import { CategoryIcon } from "@/components/shared/category-icon";
import { SectionHeading } from "@/components/shared/section-heading";
import { Skeleton } from "@/components/ui/skeleton";

export function RoadmapsTeaser() {
  const t = useTranslations("home.roadmaps");
  const locale = useLocale();
  const { data } = useRoadmaps();
  if (data?.length === 0) return null; // roadmaps have no admin screen: they start empty
  return (
    <section className="container-page space-y-10">
      <SectionHeading title={t("title")} description={t("description")} />
      <div className="grid gap-5 md:grid-cols-3">
        {!data && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-48 rounded-3xl" />)}
        {data?.slice(0, 3).map((r) => (
          <Link key={r.slug} href={`/roadmaps/${r.slug}`} className="group flex flex-col gap-4 rounded-3xl border bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-primary"><CategoryIcon name={r.icon} className="size-5" /></span>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold">{pick(r.title, locale)}</h3>
              <p className="text-sm text-muted-foreground">{pick(r.description, locale)}</p>
            </div>
            <p className="mt-auto flex items-center justify-between text-sm font-semibold text-primary">
              {t("steps", { count: r.courses.length })}
              <ArrowRight className="size-4 rtl-flip transition group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
