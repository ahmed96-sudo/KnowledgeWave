import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Catalog } from "@/components/course/catalog";
import { CourseGrid } from "@/components/course/course-grid";
import { PageHeader } from "@/components/shared/page-header";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  return { title: t("title") };
}

export default async function CoursesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("catalog");
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      {/* Catalog reads the URL (useSearchParams), so it needs a Suspense boundary. */}
      <Suspense fallback={<div className="container-page py-10"><CourseGrid loading skeletons={6} /></div>}>
        <Catalog />
      </Suspense>
    </>
  );
}
