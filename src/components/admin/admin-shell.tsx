"use client";

import { BookOpen, History, LayoutDashboard, Receipt, Star, Tags, Ticket, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { AreaShell, type NavItem } from "@/components/shared/area-shell";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("admin.nav");
  const items: NavItem[] = [
    { href: "/admin", label: t("overview"), icon: LayoutDashboard, exact: true },
    { href: "/admin/users", label: t("users"), icon: Users },
    { href: "/admin/courses", label: t("courses"), icon: BookOpen },
    { href: "/admin/orders", label: t("orders"), icon: Receipt },
    { href: "/admin/reviews", label: t("reviews"), icon: Star },
    { href: "/admin/categories", label: t("categories"), icon: Tags },
    { href: "/admin/coupons", label: t("coupons"), icon: Ticket },
    { href: "/admin/audit", label: t("audit"), icon: History },
  ];
  return <AreaShell label={t("label")} roles={["admin"]} items={items}>{children}</AreaShell>;
}
