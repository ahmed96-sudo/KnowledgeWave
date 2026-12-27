"use client";

import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useLocale, useTranslations } from "next-intl";
import { useCourseAnalytics, useMyCourses } from "@/lib/api/instructor-hooks";
import { isHttpMode } from "@/lib/api";
import { formatCurrency, formatNumber, pick } from "@/lib/format";
import { sum } from "@/lib/analytics";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";

const tip = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" };
const tick = { fill: "var(--muted-foreground)", fontSize: 12 };

function Card({ title, children, aria }: { title: string; children: React.ReactNode; aria: string }) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-card"><h2 className="mb-4 font-bold">{title}</h2><div className="h-64 w-full" dir="ltr" role="img" aria-label={aria}>{children}</div></section>
  );
}

/** Pass `courses` to analyse a different set (the admin reuses this for every course). */
export function CourseAnalytics({ courses: given }: { courses?: { slug: string; title: { en: string; ar: string } }[] }) {
  const t = useTranslations("instructor.analytics");
  const locale = useLocale();
  const { data: mine } = useMyCourses();
  const courses = given ?? mine;
  const [picked, setPicked] = useState("");
  const slug = picked || courses?.[0]?.slug;
  const { data } = useCourseAnalytics(slug);
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { month: "short", day: "numeric" });

  if (courses && courses.length === 0) return <div className="space-y-6"><h1 className="text-3xl font-extrabold">{t("title")}</h1><EmptyState title={t("emptyTitle")} description={t("emptyBody")} /></div>;

  const series = data?.series.map((p) => ({ label: fmt.format(p.date), enrollments: p.enrollments })) ?? [];
  const totalEnroll = data ? sum(data.series.map((p) => p.enrollments)) : 0;
  const revenue = data ? sum(data.series.map((p) => p.revenue)) : 0;
  const avgCompletion = data && data.completion.length ? Math.round(sum(data.completion.map((c) => c.percent)) / data.completion.length) : 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></div>
        <select value={slug ?? ""} onChange={(e) => setPicked(e.target.value)} aria-label={t("course")} className="h-10 max-w-72 rounded-full border border-input bg-card px-4 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/25">
          {courses?.map((c) => <option key={c.slug} value={c.slug}>{pick(c.title, locale)}</option>)}
        </select>
      </header>
      {!data && <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-72 rounded-3xl" /><Skeleton className="h-72 rounded-3xl" /></div>}
      {data && (
        <>
          <dl className="grid gap-4 sm:grid-cols-3">
            {[[t("enrollments90"), formatNumber(totalEnroll, locale)], [t("revenue90"), formatCurrency(revenue, locale)], [t("avgCompletion"), `${avgCompletion}%`]].map(([label, value]) => (
              <div key={label} className="rounded-3xl border bg-card p-5 shadow-card"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-3xl font-extrabold text-primary">{value}</dd></div>
            ))}
          </dl>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card title={t("enrollmentsTitle")} aria={t("enrollmentsAria", { count: totalEnroll })}>
              <ResponsiveContainer width="100%" height="100%"><AreaChart data={series} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tickLine={false} axisLine={false} interval={12} tick={tick} /><YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={tick} />
                <Tooltip contentStyle={tip} /><Area type="monotone" dataKey="enrollments" stroke="var(--primary)" strokeWidth={2} fill="var(--primary)" fillOpacity={0.15} />
              </AreaChart></ResponsiveContainer>
            </Card>
            <Card title={t("dropoffTitle")} aria={t("dropoffAria")}>
              <ResponsiveContainer width="100%" height="100%"><BarChart data={data.completion.map((c, i) => ({ name: String(i + 1), percent: c.percent, title: pick(c.title, locale) }))} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="name" tickLine={false} axisLine={false} tick={tick} /><YAxis tickLine={false} axisLine={false} domain={[0, 100]} unit="%" tick={tick} />
                <Tooltip contentStyle={tip} formatter={(v) => [`${v}%`, ""]} separator="" /><Bar dataKey="percent" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart></ResponsiveContainer>
            </Card>
            <Card title={t("ratingsTitle")} aria={t("ratingsAria")}>
              <ResponsiveContainer width="100%" height="100%"><BarChart layout="vertical" data={data.ratings.map((r) => ({ name: `${r.stars}★`, count: r.count }))} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke="var(--border)" /><XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} tick={tick} /><YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={36} tick={tick} />
                <Tooltip contentStyle={tip} /><Bar dataKey="count" fill="var(--warning)" radius={[0, 6, 6, 0]} />
              </BarChart></ResponsiveContainer>
            </Card>
          </div>
          {!isHttpMode && <p className="text-xs text-muted-foreground">{t("demoNote")}</p>}
        </>
      )}
    </div>
  );
}
