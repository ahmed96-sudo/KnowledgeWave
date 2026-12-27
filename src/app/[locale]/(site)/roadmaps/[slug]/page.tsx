import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { metaRoadmap, mockRoadmapSlugs, staticParamsEnabled } from "@/lib/api/server-catalog";
import { RoadmapDetail } from "@/components/roadmaps/roadmap-detail";

export function generateStaticParams() {
  return staticParamsEnabled ? routing.locales.flatMap((locale) => mockRoadmapSlugs().map((slug) => ({ locale, slug }))) : [];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const r = await metaRoadmap(slug);
  return r ? { title: r.title[locale === "ar" ? "ar" : "en"], description: r.description[locale === "ar" ? "ar" : "en"] } : { robots: { index: false } };
}

export default async function RoadmapPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  // http mode: the client component shows the not-found state itself (a failed metadata fetch must not 404 a real page).
  if (staticParamsEnabled && !(await metaRoadmap(slug))) notFound();
  return <RoadmapDetail slug={slug} />;
}
