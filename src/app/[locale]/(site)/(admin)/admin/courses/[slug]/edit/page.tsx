import { setRequestLocale } from "next-intl/server";
import { CourseBuilder } from "@/components/instructor/course-builder";

export default async function AdminEditCoursePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  return <CourseBuilder slug={slug} backHref="/admin/courses" />;
}
