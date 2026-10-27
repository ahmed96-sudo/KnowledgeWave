import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PlayerPage } from "@/components/player/player-page";
import { courses } from "@/lib/mock-data";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = courses.find((x) => x.slug === slug);
  return c ? { title: c.title[locale === "ar" ? "ar" : "en"], robots: { index: false } } : {};
}

export default async function LessonPage({ params }: { params: Promise<{ locale: string; slug: string; lessonId: string }> }) {
  const { locale, slug, lessonId } = await params;
  setRequestLocale(locale);
  return <PlayerPage slug={slug} lessonId={lessonId} />;
}
