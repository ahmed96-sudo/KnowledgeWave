"use client";

import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession } from "@/stores/session";
import { RequireUser } from "@/components/student/require-user";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number; exact?: boolean };

/** Renders children only for allowed roles. An admin who is acting as someone else keeps admin-area access. */
export function RequireRole({ roles, children }: { roles: ("student" | "instructor" | "admin")[]; children: React.ReactNode }) {
  const t = useTranslations("area");
  const user = useSession((s) => s.user);
  const realUser = useSession((s) => s.realUser);
  const allowed = !!user && (roles.includes(user.role) || realUser?.role === "admin");
  return (
    <RequireUser>
      {allowed ? children : (
        <div className="grid min-h-[50vh] place-items-center text-center">
          <div className="max-w-sm space-y-4"><h1 className="text-2xl font-bold">{t("forbiddenTitle")}</h1><p className="text-muted-foreground">{t("forbiddenBody")}</p>
            <Link href="/dashboard" className={buttonVariants({ className: "rounded-full" })}>{t("goBack")}</Link></div>
        </div>
      )}
    </RequireUser>
  );
}

/** Sidebar on desktop, scrollable tab bar on phones, around a role-protected area. */
export function AreaShell({ items, label, roles, extra, children }: { items: NavItem[]; label: string; roles: ("student" | "instructor" | "admin")[]; extra?: NavItem[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = (i: NavItem) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/"));
  const link = (i: NavItem, muted = false) => {
    const on = !muted && active(i);
    return (
      <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}
        className={cn("flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors", on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
        <i.icon className="size-[1.1rem]" /><span>{i.label}</span>
        {!!i.badge && <span className={cn("ms-auto grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold", on ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground")}>{i.badge}</span>}
      </Link>
    );
  };
  return (
    <RequireRole roles={roles}>
      <div className="container-page grid grid-cols-[minmax(0,1fr)] gap-6 py-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
        <aside className="min-w-0 print:hidden lg:sticky lg:top-24 lg:self-start">
          <nav aria-label={label} className="flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden">
            {items.map((i) => link(i))}
            {extra && <><span className="mx-2 hidden h-px bg-border lg:my-2 lg:block" />{extra.map((i) => link(i, true))}</>}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </RequireRole>
  );
}
