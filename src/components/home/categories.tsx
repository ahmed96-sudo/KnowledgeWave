"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCategories, useCourses } from "@/lib/api/hooks";
import { pick } from "@/lib/format";
import { CategoryIcon } from "@/components/shared/category-icon";
import { SectionHeading } from "@/components/shared/section-heading";
import { Skeleton } from "@/components/ui/skeleton";

export function Categories() {
  const t = useTranslations("home.categories");
  const locale = useLocale();
  const { data: categories } = useCategories();
  const { data: counts } = useCourses({ pageSize: 1 });
  if (categories?.length === 0) return null; // a fresh server has none: no empty section

  return (
    <section className="container-page space-y-10">
      <SectionHeading title={t("title")} description={t("description")} />
      <ul className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {!categories && Array.from({ length: 8 }, (_, i) => <li key={i}><Skeleton className="h-40 w-full rounded-3xl" /></li>)}
        {categories?.map((c) => (
          <li key={c.slug}>
            <Link href={`/courses?category=${c.slug}`} className="group flex h-full flex-col items-center gap-3 rounded-3xl border bg-card p-6 text-center shadow-card transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg">
              <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                <CategoryIcon name={c.icon} className="size-6" />
              </span>
              <span className="font-bold">{pick(c.name, locale)}</span>
              <span className="text-xs text-muted-foreground">{t("courses", { count: counts?.facets.category[c.slug] ?? 0 })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
