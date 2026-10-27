import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InstructorsList } from "@/components/instructors/instructors-list";
import { PageHeader } from "@/components/shared/page-header";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "instructors" }))("title") };
}

export default async function InstructorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("instructors");
  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <InstructorsList />
    </>
  );
}
