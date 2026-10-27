import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { InstructorCourses } from "@/components/instructor/courses-list";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "instructor.nav" }))("courses"), robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <InstructorCourses />;
}
