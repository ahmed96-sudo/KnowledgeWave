"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpen, DollarSign, GraduationCap, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAdminOverview } from "@/lib/api/admin-hooks";
import { isHttpMode } from "@/lib/api";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/student/stat-card";

export function AdminOverview() {
  const t = useTranslations("admin.overview");
  const locale = useLocale();
  const { data } = useAdminOverview();
  if (!data) return <div className="space-y-6" aria-busy><Skeleton className="h-12 w-72" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div><Skeleton className="h-72 rounded-3xl" /></div>;
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { month: "short", day: "numeric" });
  const chart = data.series.map((p) => ({ label: fmt.format(p.date), enrollments: p.enrollments }));

  return (
    <div className="space-y-8">
      <header><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Users className="size-5" />} label={t("users")} value={formatNumber(data.users, locale)} sub={t("userSplit", { students: data.students, instructors: data.instructors })} />
        <StatCard icon={<BookOpen className="size-5" />} label={t("courses")} value={formatNumber(data.courses, locale)} sub={t("courseSplit", { published: data.published, drafts: data.drafts })} />
        <StatCard icon={<GraduationCap className="size-5" />} label={t("enrollments")} value={formatNumber(data.enrollments, locale)} sub={t("orders", { count: data.orders })} />
        <StatCard icon={<DollarSign className="size-5" />} label={t(isHttpMode ? "revenueGross" : "revenue")} value={formatCurrency(data.revenue30, locale)} sub={t(isHttpMode ? "revenueGrossNote" : "revenueNote")} />
      </div>
      <section className="rounded-3xl border bg-card p-5 shadow-card" aria-labelledby="enr">
        <h2 id="enr" className="mb-4 font-bold">{t("enrollmentsChart")}</h2>
        <div className="h-64 w-full" dir="ltr" role="img" aria-label={t("chartAria")}>
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="label" tickLine={false} axisLine={false} interval={4} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }} />
            <Area type="monotone" dataKey="enrollments" stroke="var(--primary)" strokeWidth={2} fill="var(--primary)" fillOpacity={0.15} />
          </AreaChart></ResponsiveContainer>
        </div>
      </section>
      <section className="rounded-3xl border bg-card p-5 shadow-card" aria-labelledby="rec">
        <div className="mb-3 flex items-center justify-between"><h2 id="rec" className="font-bold">{t("recent")}</h2><Link href="/admin/audit" className="text-sm font-semibold text-primary hover:underline">{t("viewAudit")}</Link></div>
        {data.recent.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{t("noActivity")}</p> : (
          <ul className="divide-y text-sm">{data.recent.map((e) => <li key={e.id} className="flex items-center justify-between gap-3 py-2.5"><span className="min-w-0 truncate">{e.summary}</span><span className="shrink-0 text-xs text-muted-foreground">{formatDate(e.at, locale)}</span></li>)}</ul>
        )}
      </section>
    </div>
  );
}
