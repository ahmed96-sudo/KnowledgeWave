"use client";

import { BarChart3, BookOpen, GraduationCap, LayoutDashboard, MessagesSquare, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { AreaShell, type NavItem } from "@/components/shared/area-shell";
import { useInstructorQuestions } from "@/lib/api/instructor-hooks";

export function InstructorShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("instructor.nav");
  const { data: questions } = useInstructorQuestions();
  const open = questions?.filter((q) => !q.resolved && q.replies.every((r) => r.role === "student")).length ?? 0;
  const items: NavItem[] = [
    { href: "/instructor", label: t("dashboard"), icon: LayoutDashboard, exact: true },
    { href: "/instructor/courses", label: t("courses"), icon: BookOpen },
    { href: "/instructor/students", label: t("students"), icon: Users },
    { href: "/instructor/questions", label: t("questions"), icon: MessagesSquare, badge: open },
    { href: "/instructor/analytics", label: t("analytics"), icon: BarChart3 },
  ];
  return <AreaShell label={t("label")} roles={["instructor", "admin"]} items={items} extra={[{ href: "/my-courses", label: t("learning"), icon: GraduationCap }]}>{children}</AreaShell>;
}
