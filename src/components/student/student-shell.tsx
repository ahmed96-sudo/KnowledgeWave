"use client";

import { Award, BookOpen, Bell, Heart, LayoutDashboard, Receipt, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useUserData } from "@/lib/api/student-hooks";
import { cn } from "@/lib/utils";
import { RequireUser } from "./require-user";

const items = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/my-courses", key: "myCourses", icon: BookOpen },
  { href: "/wishlist", key: "wishlist", icon: Heart },
  { href: "/orders", key: "orders", icon: Receipt },
  { href: "/certificates", key: "certificates", icon: Award },
  { href: "/notifications", key: "notifications", icon: Bell },
  { href: "/profile", key: "profile", icon: UserRound },
] as const;

function Nav() {
  const t = useTranslations("student.nav");
  const pathname = usePathname();
  const { data } = useUserData();
  const unread = data?.notifications.filter((n) => !n.read).length ?? 0;

  return (
    <nav aria-label={t("label")} className="flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden">
      {items.map(({ href, key, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={cn("flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors", active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Icon className="size-[1.1rem]" />
            <span>{t(key)}</span>
            {key === "notifications" && unread > 0 && <span className={cn("ms-auto grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold", active ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground")}>{unread}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** Sidebar (desktop) / scrollable tab bar (mobile) around every learner page. */
export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <RequireUser>
      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
        <aside className="min-w-0 print:hidden lg:sticky lg:top-24 lg:self-start"><Nav /></aside>
        <div className="min-w-0">{children}</div>
      </div>
    </RequireUser>
  );
}
