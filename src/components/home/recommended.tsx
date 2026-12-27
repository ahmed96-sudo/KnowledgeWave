"use client";

import { useTranslations } from "next-intl";
import { useRecommended } from "@/lib/api/hooks";
import { usePrefs } from "@/stores/prefs";
import { CourseGrid } from "@/components/course/course-grid";
import { SectionHeading } from "@/components/shared/section-heading";

/** "Recommended for you": based on categories the visitor has opened; otherwise the top picks. */
export function Recommended() {
  const t = useTranslations("home.recommended");
  const viewed = usePrefs((s) => s.viewedCategories);
  const { data } = useRecommended({ viewedCategories: viewed, limit: 3 });
  if (data?.length === 0) return null;
  return (
    <section className="container-page space-y-10">
      <SectionHeading title={viewed.length ? t("titlePersonal") : t("title")} description={viewed.length ? t("descriptionPersonal") : t("description")} />
      <CourseGrid courses={data} loading={!data} skeletons={3} />
    </section>
  );
}
