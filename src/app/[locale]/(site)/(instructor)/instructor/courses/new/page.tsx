import { setRequestLocale } from "next-intl/server";
import { CourseBuilder } from "@/components/instructor/course-builder";

export default async function NewCoursePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CourseBuilder />;
}
