import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InstructorQuestions } from "@/components/instructor/questions";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "instructor.nav" }))("questions"), robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <InstructorQuestions />;
}
