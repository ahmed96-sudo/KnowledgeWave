"use client";

import { useTranslations } from "next-intl";
import { useCourses, useInstructors } from "@/lib/api/hooks";

export function Stats() {
  const t = useTranslations("home.stats");
  const courses = useCourses({ pageSize: 1 }).data?.total;
  const instructors = useInstructors().data?.length;
  // "200K+" and "4.8" are marketing numbers; the counts come from the catalog (a dash until loaded, or when empty).
  const count = (n: number | undefined, plus = false) => (n ? `${n}${plus ? "+" : ""}` : "–");
  const items = [
    { value: "200K+", label: t("learners") },
    { value: count(courses, true), label: t("courses") },
    { value: count(instructors), label: t("instructors") },
    { value: "4.8", label: t("rating") },
  ];
  return (
    <section aria-label={t("title")} className="container-page">
      <p className="mb-6 text-center text-sm text-muted-foreground">{t("title")}</p>
      <dl className="grid grid-cols-2 gap-4 rounded-3xl border bg-card p-6 shadow-card sm:grid-cols-4 sm:p-8">
        {items.map((s) => (
          <div key={s.label} className="text-center">
            <dt className="sr-only">{s.label}</dt>
            <dd className="text-3xl font-extrabold text-primary sm:text-4xl" dir="ltr">{s.value}</dd>
            <p aria-hidden className="mt-1 text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </dl>
    </section>
  );
}
