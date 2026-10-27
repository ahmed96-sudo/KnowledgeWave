import { setRequestLocale } from "next-intl/server";
import { StudentShell } from "@/components/student/student-shell";

export default async function StudentLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <StudentShell>{children}</StudentShell>;
}
