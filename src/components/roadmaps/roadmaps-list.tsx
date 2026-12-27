"use client";

import { ArrowRight, Clock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRoadmaps } from "@/lib/api/hooks";
import { pick } from "@/lib/format";
import { CategoryIcon } from "@/components/shared/category-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export function RoadmapsList() {
  const t = useTranslations("roadmaps");
  const locale = useLocale();
  const { data } = useRoadmaps();
  return (
    <div className="container-page grid gap-6 py-12 md:grid-cols-2 lg:grid-cols-3">
      {!data && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56 rounded-3xl" />)}
      {data?.length === 0 && <div className="col-span-full"><EmptyState title={t("emptyTitle")} description={t("emptyBody")} /></div>}
      {data?.map((r) => (
        <Link key={r.slug} href={`/roadmaps/${r.slug}`} className="group flex flex-col gap-4 rounded-3xl border bg-card p-7 shadow-card transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg">
          <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-primary"><CategoryIcon name={r.icon} className="size-6" /></span>
          <div className="space-y-2">
            <h2 className="text-xl font-bold">{pick(r.title, locale)}</h2>
            <p className="text-sm text-muted-foreground">{pick(r.description, locale)}</p>
          </div>
          <div className="mt-auto flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Clock className="size-4" />{t("steps", { count: r.courses.length })}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-primary">{t("view")} <ArrowRight className="size-4 rtl-flip" /></span>
          </div>
        </Link>
      ))}
    </div>
  );
}
