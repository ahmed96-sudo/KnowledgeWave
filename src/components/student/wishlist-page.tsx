"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCoursesBySlugs } from "@/lib/api/hooks";
import { useUserData } from "@/lib/api/student-hooks";
import { CourseGrid } from "@/components/course/course-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

export function WishlistPage() {
  const t = useTranslations("wishlist");
  const { data } = useUserData();
  const slugs = data?.wishlist ?? [];
  const { data: courses } = useCoursesBySlugs(slugs);
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      {data && slugs.length === 0 ? (
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/courses" className={buttonVariants({ className: "rounded-full" })}>{t("browse")}</Link>} />
      ) : (
        <CourseGrid courses={slugs.length ? courses : undefined} loading={!data || (slugs.length > 0 && !courses)} skeletons={3} className="lg:grid-cols-2 xl:grid-cols-3" />
      )}
    </div>
  );
}
