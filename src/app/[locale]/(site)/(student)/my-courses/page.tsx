import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyCourses } from "@/components/student/my-courses";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "myCourses" }))("title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MyCourses />;
}
