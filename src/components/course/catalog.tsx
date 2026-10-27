"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useCategories, useCourses } from "@/lib/api/hooks";
import type { CourseQuery, CourseSort } from "@/lib/catalog";
import type { Level } from "@/lib/schemas";
import { pick } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SearchBox } from "@/components/layout/search-box";
import { CourseGrid } from "./course-grid";
import { CourseCard } from "./course-card";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 9;
const LEVELS: Level[] = ["beginner", "intermediate", "advanced"];
const SORTS: CourseSort[] = ["popular", "rating", "newest", "price-asc", "price-desc"];
const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

/** All filter state lives in the URL, so views are shareable and the back button works. */
export function Catalog() {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [view, setView] = useState<"grid" | "list">("grid");
  const { data: categories } = useCategories();

  const query: CourseQuery = useMemo(() => ({
    q: sp.get("q") ?? undefined,
    category: list(sp.get("category")),
    level: list(sp.get("level")) as Level[],
    language: list(sp.get("lang")) as ("en" | "ar")[],
    price: (sp.get("price") as "free" | "paid" | null) ?? undefined,
    minRating: sp.get("rating") ? Number(sp.get("rating")) : undefined,
    sort: (sp.get("sort") as CourseSort | null) ?? "popular",
    page: Number(sp.get("page") ?? 1) || 1,
    pageSize: PAGE_SIZE,
  }), [sp]);

  const { data, isPending, isPlaceholderData } = useCourses(query);

  const update = useCallback((patch: Record<string, string | string[] | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      const val = Array.isArray(v) ? v.join(",") : v;
      if (val) next.set(k, val); else next.delete(k);
    }
    if (!("page" in patch)) next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [sp, router, pathname]);

  const toggle = (key: string, current: string[], value: string) =>
    update({ [key]: current.includes(value) ? current.filter((x) => x !== value) : [...current, value] });

  const activeCount = (query.category?.length ?? 0) + (query.level?.length ?? 0) + (query.language?.length ?? 0) + (query.price ? 1 : 0) + (query.minRating ? 1 : 0);
  const clearAll = () => update({ category: null, level: null, lang: null, price: null, rating: null, q: null });

  const Filters = (
    <div className="space-y-7">
      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-bold">{t("category")}</legend>
        {categories?.map((c) => (
          <Label key={c.slug} className="flex cursor-pointer items-center gap-2.5 font-normal">
            <Checkbox checked={!!query.category?.includes(c.slug)} onCheckedChange={() => toggle("category", query.category ?? [], c.slug)} />
            <span className="flex-1">{pick(c.name, locale)}</span>
            <span className="text-xs text-muted-foreground">{data?.facets.category[c.slug] ?? 0}</span>
          </Label>
        ))}
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-bold">{t("level")}</legend>
        {LEVELS.map((l) => (
          <Label key={l} className="flex cursor-pointer items-center gap-2.5 font-normal">
            <Checkbox checked={!!query.level?.includes(l)} onCheckedChange={() => toggle("level", query.level ?? [], l)} />
            <span className="flex-1">{t(`levels.${l}`)}</span>
            <span className="text-xs text-muted-foreground">{data?.facets.level[l] ?? 0}</span>
          </Label>
        ))}
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-bold">{t("language")}</legend>
        {(["en", "ar"] as const).map((l) => (
          <Label key={l} className="flex cursor-pointer items-center gap-2.5 font-normal">
            <Checkbox checked={!!query.language?.includes(l)} onCheckedChange={() => toggle("lang", query.language ?? [], l)} />
            <span>{t(`languages.${l}`)}</span>
          </Label>
        ))}
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-bold">{t("price")}</legend>
        <div className="flex gap-2">
          {([null, "free", "paid"] as const).map((p) => (
            <Button key={p ?? "all"} type="button" size="sm" variant={(query.price ?? null) === p ? "default" : "outline"} className="flex-1 rounded-full" onClick={() => update({ price: p })}>
              {t(`prices.${p ?? "all"}`)}
            </Button>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-bold">{t("rating")}</legend>
        <div className="flex gap-2">
          {[null, 4, 4.5].map((r) => (
            <Button key={r ?? "any"} type="button" size="sm" variant={(query.minRating ?? null) === r ? "default" : "outline"} className="flex-1 rounded-full" onClick={() => update({ rating: r ? String(r) : null })}>
              {r ? `${r}+` : t("prices.all")}
            </Button>
          ))}
        </div>
      </fieldset>
    </div>
  );

  const chips: { label: string; remove: () => void }[] = [
    ...(query.q ? [{ label: `“${query.q}”`, remove: () => update({ q: null }) }] : []),
    ...(query.category ?? []).map((c) => ({ label: pick(categories?.find((x) => x.slug === c)?.name ?? { en: c, ar: c }, locale), remove: () => toggle("category", query.category ?? [], c) })),
    ...(query.level ?? []).map((l) => ({ label: t(`levels.${l}`), remove: () => toggle("level", query.level ?? [], l) })),
    ...(query.language ?? []).map((l) => ({ label: t(`languages.${l}`), remove: () => toggle("lang", query.language ?? [], l) })),
    ...(query.price ? [{ label: t(`prices.${query.price}`), remove: () => update({ price: null }) }] : []),
    ...(query.minRating ? [{ label: `${query.minRating}+ ★`, remove: () => update({ rating: null }) }] : []),
  ];

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[17rem_1fr] lg:gap-10">
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-3xl border bg-card p-6 shadow-card">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-bold">{t("filters")}</h2>
            {activeCount > 0 && <button type="button" onClick={clearAll} className="text-xs font-semibold text-primary hover:underline">{t("clear")}</button>}
          </div>
          {Filters}
        </div>
      </aside>

      <div className="min-w-0 space-y-6">
        <SearchBox size="lg" className="lg:hidden" />
        <div className="flex flex-wrap items-center gap-3">
          <p className="me-auto text-sm text-muted-foreground" aria-live="polite">
            {data ? t("results", { count: data.total }) : " "}
          </p>
          <Sheet>
            <SheetTrigger render={<Button variant="outline" className="rounded-full lg:hidden" />}><SlidersHorizontal /> {t("filters")}{activeCount > 0 && ` (${activeCount})`}</SheetTrigger>
            <SheetContent side={locale === "ar" ? "right" : "left"} className="w-full overflow-y-auto sm:max-w-sm">
              <SheetHeader><SheetTitle>{t("filters")}</SheetTitle></SheetHeader>
              <div className="px-4 pb-8">{Filters}</div>
            </SheetContent>
          </Sheet>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only sm:not-sr-only text-muted-foreground">{t("sortBy")}</span>
            <select value={query.sort} onChange={(e) => update({ sort: e.target.value === "popular" ? null : e.target.value })}
              className="h-10 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25">
              {SORTS.map((s) => <option key={s} value={s}>{t(`sorts.${s}`)}</option>)}
            </select>
          </label>
          <div className="hidden rounded-full border bg-card p-1 sm:flex" role="group" aria-label={t("view")}>
            {([["grid", LayoutGrid], ["list", List]] as const).map(([v, Icon]) => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} aria-label={t(`views.${v}`)}
                className={cn("grid size-8 place-items-center rounded-full", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>

        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c.label}>
                <button type="button" onClick={c.remove} className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-primary hover:bg-accent">
                  {c.label} <X className="size-3.5" /><span className="sr-only">{t("remove")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className={cn("transition-opacity", isPlaceholderData && "opacity-60")}>
          {isPending ? (
            <CourseGrid loading skeletons={PAGE_SIZE} className="lg:grid-cols-2 xl:grid-cols-3" />
          ) : data && data.items.length === 0 ? (
            <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Button onClick={clearAll} variant="outline" className="rounded-full">{t("clear")}</Button>} />
          ) : view === "grid" ? (
            <CourseGrid courses={data?.items} className="lg:grid-cols-2 xl:grid-cols-3" />
          ) : (
            <div className="space-y-4">
              {data?.items.map((c) => <CourseCard key={c.id} course={c} heading="h2" className="sm:flex-row sm:[&>div:first-child]:w-64 sm:[&>div:first-child]:shrink-0" />)}
            </div>
          )}
        </div>

        {data && data.pageCount > 1 && (
          <nav className="flex items-center justify-center gap-1.5 pt-4" aria-label={t("pagination")}>
            <Button variant="outline" size="icon-lg" className="rounded-full" disabled={data.page === 1} onClick={() => update({ page: String(data.page - 1) })} aria-label={t("previous")}><ChevronLeft className="rtl-flip" /></Button>
            {Array.from({ length: data.pageCount }, (_, i) => i + 1).map((p) => (
              <Button key={p} variant={p === data.page ? "default" : "ghost"} size="icon-lg" className="rounded-full" aria-current={p === data.page ? "page" : undefined} onClick={() => update({ page: String(p) })}>{p}</Button>
            ))}
            <Button variant="outline" size="icon-lg" className="rounded-full" disabled={data.page === data.pageCount} onClick={() => update({ page: String(data.page + 1) })} aria-label={t("next")}><ChevronRight className="rtl-flip" /></Button>
          </nav>
        )}
      </div>
    </div>
  );
}
