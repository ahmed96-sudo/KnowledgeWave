"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useInstructorStudents, useMyCourses } from "@/lib/api/instructor-hooks";
import { formatDate, pick } from "@/lib/format";
import { normalize } from "@/lib/search";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";

export function InstructorStudents() {
  const t = useTranslations("instructor.students");
  const locale = useLocale();
  const { data: rows } = useInstructorStudents();
  const { data: courses } = useMyCourses();
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("");

  const shown = useMemo(() => (rows ?? [])
    .filter((r) => (!course || r.course === course) && (!q || normalize(`${r.name} ${r.email}`).includes(normalize(q))))
    .sort((a, b) => Number(b.real) - Number(a.real) || b.lastActive.localeCompare(a.lastActive)), [rows, q, course]);

  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-10 rounded-full ps-10" /></div>
        <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label={t("course")} className="h-10 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25">
          <option value="">{t("allCourses")}</option>
          {courses?.map((c) => <option key={c.slug} value={c.slug}>{pick(c.title, locale)}</option>)}
        </select>
      </div>
      {!rows && <Skeleton className="h-64 rounded-3xl" />}
      {rows && shown.length === 0 && <EmptyState title={t("emptyTitle")} description={t("emptyBody")} />}
      {shown.length > 0 && (
        <div className="relative overflow-x-auto rounded-3xl border bg-card shadow-card">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="border-b bg-muted/50 text-start text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-5 py-3 text-start font-semibold">{t("student")}</th><th className="px-5 py-3 text-start font-semibold">{t("course")}</th><th className="px-5 py-3 text-start font-semibold">{t("progress")}</th><th className="px-5 py-3 text-start font-semibold">{t("lastActive")}</th></tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((r) => (
                <tr key={r.id} data-testid="student-row">
                  <td className="px-5 py-3"><span className="flex items-center gap-2 font-semibold">{r.name}{!r.real && <Badge variant="secondary" className="rounded-md text-[10px]">{t("demo")}</Badge>}</span><span className="text-xs text-muted-foreground" dir="ltr">{r.email}</span></td>
                  <td className="max-w-56 truncate px-5 py-3">{pick(r.courseTitle, locale)}</td>
                  <td className="px-5 py-3"><div className="flex items-center gap-3"><Progress value={r.progress} className="w-28" aria-label={`${r.progress}%`} /><span className="tabular-nums text-xs text-muted-foreground">{r.progress}%</span></div></td>
                  <td className="px-5 py-3 text-muted-foreground">{formatDate(r.lastActive, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
