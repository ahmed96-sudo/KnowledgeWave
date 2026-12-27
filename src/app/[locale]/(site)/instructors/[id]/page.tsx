import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { metaInstructor, mockInstructorIds, staticParamsEnabled } from "@/lib/api/server-catalog";
import { InstructorProfile } from "@/components/instructors/instructor-profile";

export function generateStaticParams() {
  return staticParamsEnabled ? routing.locales.flatMap((locale) => mockInstructorIds().map((id) => ({ locale, id }))) : [];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const i = await metaInstructor(id);
  return i ? { title: i.name[locale === "ar" ? "ar" : "en"] } : { robots: { index: false } };
}

export default async function InstructorPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <InstructorProfile id={id} />;
}
