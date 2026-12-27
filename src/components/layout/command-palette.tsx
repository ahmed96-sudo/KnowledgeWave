"use client";

import { useEffect, useMemo, useState } from "react";
import { useTheme } from "@/components/providers/theme";
import { useLocale, useTranslations } from "next-intl";
import { BookOpen, Compass, DollarSign, HelpCircle, Home, Info, Languages, LayoutDashboard, LogIn, LogOut, Mail, Map as MapIcon, Moon, Sun, Users } from "lucide-react";
import { toast } from "sonner";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";
import { usePathname, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import { useSearch } from "@/lib/api/hooks";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { normalize } from "@/lib/search";
import { pick } from "@/lib/format";
import { useSession } from "@/stores/session";
import { usePrefs } from "@/stores/prefs";
import { useUi } from "@/stores/ui";
import { markSignOut } from "@/lib/auth/signout-flag";

/** Global Ctrl/⌘+K palette: pages, actions and live course search in one place. */
export function CommandPalette() {
  const t = useTranslations("palette");
  const nav = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { user, signOut } = useSession();
  const { recentSearches, addSearch } = usePrefs();
  const { paletteOpen: open, setPaletteOpen: setOpen } = useUi();
  const [q, setQ] = useState("");
  // Highlighted item. `null` means "the first one", so it resets whenever the query changes.
  const [picked, setPicked] = useState<string | null>(null);
  const debounced = useDebouncedValue(q, 200);
  const { data } = useSearch(debounced);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useUi.getState().paletteOpen);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const run = (fn: () => void) => { setOpen(false); setQ(""); setPicked(null); fn(); };
  const go = (href: string) => run(() => router.push(href));

  const pages = useMemo(() => [
    { href: "/", label: nav("home"), icon: Home },
    { href: "/courses", label: nav("courses"), icon: BookOpen },
    { href: "/roadmaps", label: nav("roadmaps"), icon: MapIcon },
    { href: "/instructors", label: nav("instructors"), icon: Users },
    { href: "/pricing", label: nav("pricing"), icon: DollarSign },
    { href: "/about", label: nav("about"), icon: Info },
    { href: "/contact", label: nav("contact"), icon: Mail },
    { href: "/faq", label: nav("faq"), icon: HelpCircle },
    user ? { href: "/dashboard", label: nav("dashboard"), icon: LayoutDashboard } : { href: "/login", label: nav("login"), icon: LogIn },
  ], [nav, user]);

  const nq = normalize(q);
  const filteredPages = nq ? pages.filter((p) => normalize(p.label).includes(nq)) : pages;
  const hasResults = !!data && (data.courses.length + data.categories.length + data.instructors.length) > 0;
  const firstValue = q.trim() && hasResults
    ? data.courses[0] ? `course-${data.courses[0].id}` : data.categories[0] ? `cat-${data.categories[0].slug}` : `ins-${data.instructors[0].id}`
    : !q.trim() && recentSearches[0] ? `recent-${recentSearches[0]}`
    : filteredPages[0] ? `page-${filteredPages[0].href}` : "action-theme";

  return (
    <CommandDialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setQ(""); setPicked(null); } }} title={t("title")} description={t("description")} className="sm:max-w-xl">
      <Command shouldFilter={false} value={picked ?? firstValue} onValueChange={setPicked}>
        <CommandInput value={q} onValueChange={(v) => { setQ(v); setPicked(null); }} placeholder={t("placeholder")} />
        <CommandList className="max-h-96">
          <CommandEmpty>{t("empty")}</CommandEmpty>

          {q.trim() && hasResults && (
            <>
              {data.courses.length > 0 && (
                <CommandGroup heading={t("courses")}>
                  {data.courses.map((c) => (
                    <CommandItem key={c.id} value={`course-${c.id}`} onSelect={() => { addSearch(q); go(`/courses/${c.slug}`); }}>
                      <BookOpen /> {pick(c.title, locale)}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {data.categories.length > 0 && (
                <CommandGroup heading={t("categories")}>
                  {data.categories.map((c) => (
                    <CommandItem key={c.slug} value={`cat-${c.slug}`} onSelect={() => go(`/courses?category=${c.slug}`)}>
                      <Compass /> {pick(c.name, locale)}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {data.instructors.length > 0 && (
                <CommandGroup heading={t("instructors")}>
                  {data.instructors.map((i) => (
                    <CommandItem key={i.id} value={`ins-${i.id}`} onSelect={() => go(`/instructors/${i.id}`)}>
                      <Users /> {pick(i.name, locale)}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              <CommandSeparator />
            </>
          )}

          {!q.trim() && recentSearches.length > 0 && (
            <CommandGroup heading={t("recent")}>
              {recentSearches.map((r) => (
                <CommandItem key={r} value={`recent-${r}`} onSelect={() => go(`/courses?q=${encodeURIComponent(r)}`)}>
                  <BookOpen /> {r}
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {filteredPages.length > 0 && (
            <CommandGroup heading={t("pages")}>
              {filteredPages.map((p) => (
                <CommandItem key={p.href} value={`page-${p.href}`} onSelect={() => go(p.href)}>
                  <p.icon /> {p.label}
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {(!nq || normalize(`${t("toggleTheme")} ${t("switchLanguage")}`).includes(nq)) && (
            <CommandGroup heading={t("actions")}>
              <CommandItem value="action-theme" onSelect={() => run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark"))}>
                {resolvedTheme === "dark" ? <Sun /> : <Moon />} {t("toggleTheme")}
              </CommandItem>
              <CommandItem value="action-language" onSelect={() => run(() => router.replace(pathname, { locale: locale === "en" ? "ar" : "en" }))}>
                <Languages /> {t("switchLanguage")}
              </CommandItem>
              {user && (
                <CommandItem value="action-logout" onSelect={() => run(() => { void api.logout().catch(() => {}); markSignOut(); router.push("/"); signOut(); toast.success(nav("signedOut")); })}>
                  <LogOut /> {nav("logout")}
                </CommandItem>
              )}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
