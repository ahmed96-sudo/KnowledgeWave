"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Clock, Layers, Search, User, BookOpen, ArrowUpRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSearch } from "@/lib/api/hooks";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { highlightParts } from "@/lib/search";
import { pick } from "@/lib/format";
import { usePrefs } from "@/stores/prefs";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Item = { id: string; kind: "course" | "category" | "instructor" | "recent" | "all"; label: string; sub?: string; href: string };

function Highlight({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightParts(text, query).map((p, i) =>
        p.match ? <mark key={i} className="rounded bg-brand-soft px-0.5 text-primary">{p.text}</mark> : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}

const icons = { course: BookOpen, category: Layers, instructor: User, recent: Clock, all: ArrowUpRight };

/** Header search with live, keyboard-navigable suggestions. */
export function SearchBox({ className, size = "md", autoFocus }: { className?: string; size?: "md" | "lg"; autoFocus?: boolean }) {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebouncedValue(q, 250);
  const { data, isFetching } = useSearch(debounced);
  const { recentSearches, addSearch, clearSearches } = usePrefs();

  const trimmed = q.trim();
  const settled = trimmed === debounced.trim();

  const items = useMemo<Item[]>(() => {
    if (!trimmed) return recentSearches.map((r) => ({ id: `recent-${r}`, kind: "recent", label: r, href: `/courses?q=${encodeURIComponent(r)}` }));
    if (!data) return [];
    return [
      ...data.courses.map((c): Item => ({ id: c.id, kind: "course", label: pick(c.title, locale), href: `/courses/${c.slug}` })),
      ...data.categories.map((c): Item => ({ id: `cat-${c.slug}`, kind: "category", label: pick(c.name, locale), sub: t("category"), href: `/courses?category=${c.slug}` })),
      ...data.instructors.map((i): Item => ({ id: i.id, kind: "instructor", label: pick(i.name, locale), sub: pick(i.headline, locale), href: `/instructors/${i.id}` })),
      { id: "all", kind: "all", label: t("seeAll", { query: trimmed }), href: `/courses?q=${encodeURIComponent(trimmed)}` },
    ];
  }, [trimmed, data, recentSearches, locale, t]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const go = (item: Item) => {
    if (item.kind === "recent" || item.kind === "all") addSearch(item.kind === "all" ? trimmed : item.label);
    setOpen(false);
    router.push(item.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (!items.length) return;
      setActive((a) => (e.key === "ArrowDown" ? (a + 1) % items.length : (a - 1 + items.length) % items.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && items[active]) go(items[active]);
      else if (trimmed) {
        addSearch(trimmed);
        setOpen(false);
        router.push(`/courses?q=${encodeURIComponent(trimmed)}`);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showPanel = open && (trimmed ? true : recentSearches.length > 0);
  const loading = !!trimmed && (isFetching || !settled) && !data;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => { setQ(e.target.value); setActive(-1); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        placeholder={t("placeholder")}
        aria-label={t("label")}
        className={cn(
          "w-full rounded-full border border-input bg-card ps-10 pe-4 text-sm shadow-xs outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-3 focus:ring-ring/25",
          size === "lg" ? "h-12 text-base" : "h-10",
        )}
      />
      {showPanel && (
        <div id={listId} role="listbox" className="absolute start-0 top-full z-50 mt-2 w-full min-w-72 overflow-hidden rounded-2xl border bg-popover p-1.5 shadow-lg">
          {!trimmed && (
            <div className="flex items-center justify-between px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
              {t("recent")}
              <button type="button" onClick={clearSearches} className="hover:text-foreground">{t("clear")}</button>
            </div>
          )}
          {loading && (
            <div className="space-y-2 p-2" aria-hidden>
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-4/5" />
            </div>
          )}
          {!loading && trimmed && data && items.length === 1 && (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">{t("noResults", { query: trimmed })}</p>
          )}
          {!loading && items.map((item, idx) => {
            const Icon = icons[item.kind];
            return (
              <button
                key={item.id}
                id={`${listId}-${idx}`}
                role="option"
                type="button"
                aria-selected={idx === active}
                onMouseEnter={() => setActive(idx)}
                onClick={() => go(item)}
                className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start text-sm", idx === active ? "bg-accent text-accent-foreground" : "hover:bg-muted")}
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{item.kind === "all" ? item.label : <Highlight text={item.label} query={trimmed} />}</span>
                  {item.sub && <span className="block truncate text-xs text-muted-foreground">{item.sub}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
