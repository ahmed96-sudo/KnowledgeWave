import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { courses } from "@/lib/mock-data";
import { CourseDetail } from "@/components/course/course-detail";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => courses.map((c) => ({ locale, slug: c.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const course = courses.find((c) => c.slug === slug);
  if (!course) return {};
  const lang = locale === "ar" ? "ar" : "en";
  return { title: course.title[lang], description: course.subtitle[lang], openGraph: { images: [course.thumbnail] } };
}

export default async function CoursePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!courses.some((c) => c.slug === slug)) notFound();
  return <CourseDetail slug={slug} />;
}
