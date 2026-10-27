"use client";

import { useMemo, useState } from "react";
import { RotateCcw, Search, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { adminApi } from "@/lib/api/admin";
import { useAdminCourses } from "@/lib/api/admin-hooks";
import { useCatalogAction } from "@/lib/api/instructor-hooks";
import { useInstructors } from "@/lib/api/hooks";
import { normalize } from "@/lib/search";
import { pick } from "@/lib/format";
import type { CourseStatus } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { CourseRows } from "@/components/instructor/courses-list";

type Tab = "all" | CourseStatus | "deleted";

export function AdminCourses() {
  const t = useTranslations("admin.courses");
  const ti = useTranslations("instructor.courses");
  const locale = useLocale();
  const { data } = useAdminCourses();
  const { data: instructors } = useInstructors();
  const feature = useCatalogAction(adminApi.setFeatured);
  const restore = useCatalogAction(adminApi.restoreCourse);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");

  const shown = useMemo(() => (data ?? []).filter((c) => (tab === "deleted" ? !!c.deletedAt : !c.deletedAt && (tab === "all" || c.status === tab)) && (!q || normalize(`${c.title.en} ${c.title.ar}`).includes(normalize(q)))), [data, tab, q]);

  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList className="h-auto flex-wrap rounded-2xl p-1">{(["all", "published", "draft", "archived", "deleted"] as const).map((k) => <TabsTrigger key={k} value={k} className="rounded-xl px-4 py-1.5">{ti(`tabs.${k}`)}</TabsTrigger>)}</TabsList>
        </Tabs>
        <div className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-10 rounded-full ps-10" /></div>
      </div>
      {!data && <Skeleton className="h-64 rounded-3xl" />}
      {data && shown.length === 0 && <EmptyState title={t("emptyTitle")} />}
      {tab === "deleted" ? (
        <ul className="space-y-3">
          {shown.map((c) => (
            <li key={c.slug} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-4 shadow-card">
              <div><p className="font-bold">{pick(c.title, locale)}</p><p className="text-sm text-muted-foreground">{t("by", { name: pick(instructors?.find((i) => i.id === c.instructorId)?.name ?? { en: c.instructorId, ar: c.instructorId }, locale) })}</p></div>
              <Button variant="outline" className="rounded-full" onClick={async () => { await restore.run(c.slug); toast.success(t("toast.restored")); }}><RotateCcw /> {t("restore")}</Button>
            </li>
          ))}
        </ul>
      ) : (
        shown.length > 0 && <CourseRows courses={shown} editBase="/admin/courses" extraActions={(c) => (
          <DropdownMenuItem onClick={async () => { await feature.run(c.slug, !c.featured); toast.success(t(c.featured ? "toast.unfeatured" : "toast.featured")); }}><Star /> {c.featured ? t("unfeature") : t("feature")}</DropdownMenuItem>
        )} />
      )}
    </div>
  );
}
