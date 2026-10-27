import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RoadmapsList } from "@/components/roadmaps/roadmaps-list";
import { PageHeader } from "@/components/shared/page-header";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "roadmaps" }))("title") };
}

export default async function RoadmapsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("roadmaps");
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <RoadmapsList />
    </>
  );
}
