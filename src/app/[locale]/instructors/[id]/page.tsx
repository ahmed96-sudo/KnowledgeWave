import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { instructors } from "@/lib/mock-data";
import { InstructorProfile } from "@/components/instructors/instructor-profile";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => instructors.map((i) => ({ locale, id: i.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const i = instructors.find((x) => x.id === id);
  return i ? { title: i.name[locale === "ar" ? "ar" : "en"] } : {};
}

export default async function InstructorPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!instructors.some((i) => i.id === id)) notFound();
  return <InstructorProfile id={id} />;
}
