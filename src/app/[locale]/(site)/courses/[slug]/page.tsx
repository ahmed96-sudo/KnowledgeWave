import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { metaCourse, mockCourseSlugs, staticParamsEnabled } from "@/lib/api/server-catalog";
import { CourseDetail } from "@/components/course/course-detail";

export function generateStaticParams() {
  return staticParamsEnabled ? routing.locales.flatMap((locale) => mockCourseSlugs().map((slug) => ({ locale, slug }))) : [];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const course = await metaCourse(slug);
  if (!course) return { robots: { index: false } }; // unknown, draft or API down: never index this URL
  const lang = locale === "ar" ? "ar" : "en";
  return { title: course.title[lang], description: course.subtitle[lang], openGraph: { images: [course.thumbnail] } };
}

export default async function CoursePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  return <CourseDetail slug={slug} />;
}
