"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitcher } from "./locale-switcher";
import { MiniCart } from "./mini-cart";
import { UserMenu } from "./user-menu";
import { NotificationBell } from "./notification-bell";
import { cn } from "@/lib/utils";

export const navLinks = [
  { href: "/courses", key: "courses" },
  { href: "/roadmaps", key: "roadmaps" },
  { href: "/instructors", key: "instructors" },
  { href: "/pricing", key: "pricing" },
] as const;

export function Header() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-16 items-center gap-4 lg:gap-8">
        <Logo />
        <nav aria-label={t("main")} className="hidden items-center gap-1 lg:flex">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
              className={cn("rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground", isActive(l.href) && "bg-accent text-accent-foreground")}>
              {t(l.key)}
            </Link>
          ))}
        </nav>

        <SearchBox className="ms-auto hidden max-w-xs flex-1 md:block lg:max-w-sm" />

        <div className="ms-auto flex items-center gap-0.5 md:ms-0">
          <div className="hidden items-center sm:flex"><LocaleSwitcher /><ThemeToggle /></div>
          <NotificationBell />
          <MiniCart />
          <div className="ms-1 hidden lg:block"><UserMenu /></div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("menu")} />}><Menu className="size-5" /></SheetTrigger>
            <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full overflow-y-auto sm:max-w-sm">
              <SheetHeader><SheetTitle className="sr-only">{t("menu")}</SheetTitle><Logo /></SheetHeader>
              <div className="space-y-6 px-4 pb-6">
                <SearchBox className="md:hidden" />
                <nav aria-label={t("main")} className="flex flex-col gap-1">
                  {navLinks.map((l) => (
                    <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
                      className={cn("rounded-xl px-3 py-3 text-lg font-medium", isActive(l.href) ? "bg-accent text-accent-foreground" : "hover:bg-muted")}>
                      {t(l.key)}
                    </Link>
                  ))}
                </nav>
                <div className="flex items-center gap-1 sm:hidden"><LocaleSwitcher showLabel /><ThemeToggle /></div>
                <div onClick={() => setOpen(false)}><UserMenu stacked /></div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
