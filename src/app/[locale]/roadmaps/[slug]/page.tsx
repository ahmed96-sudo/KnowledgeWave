import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { roadmaps } from "@/lib/mock-data";
import { RoadmapDetail } from "@/components/roadmaps/roadmap-detail";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => roadmaps.map((r) => ({ locale, slug: r.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const r = roadmaps.find((x) => x.slug === slug);
  return r ? { title: r.title[locale === "ar" ? "ar" : "en"], description: r.description[locale === "ar" ? "ar" : "en"] } : {};
}

export default async function RoadmapPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!roadmaps.some((r) => r.slug === slug)) notFound();
  return <RoadmapDetail slug={slug} />;
}
