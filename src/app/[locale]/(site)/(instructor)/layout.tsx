import { setRequestLocale } from "next-intl/server";
import { InstructorShell } from "@/components/instructor/instructor-shell";

export default async function InstructorLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <InstructorShell>{children}</InstructorShell>;
}
