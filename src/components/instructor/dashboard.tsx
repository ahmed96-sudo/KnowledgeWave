"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpen, DollarSign, MessagesSquare, Plus, Star, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useInstructorDashboard } from "@/lib/api/instructor-hooks";
import { isHttpMode } from "@/lib/api";
import { useSession } from "@/stores/session";
import { formatCurrency, formatDate, formatNumber, pick } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/student/stat-card";
import { RatingStars } from "@/components/course/rating-stars";
import { EmptyState } from "@/components/shared/empty-state";

export function InstructorDashboard() {
  const t = useTranslations("instructor.dashboard");
  const locale = useLocale();
  const user = useSession((s) => s.user);
  const { data } = useInstructorDashboard();

  if (!data) return <div className="space-y-6" aria-busy><Skeleton className="h-12 w-72" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div><Skeleton className="h-72 rounded-3xl" /></div>;
  if (data.courses.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("hello", { name: user?.name.split(" ")[0] ?? "" })}</h1>
        <EmptyState title={t("emptyTitle")} description={t("emptyBody")} action={<Link href="/instructor/courses/new" className={buttonVariants({ className: "rounded-full" })}><Plus /> {t("create")}</Link>} />
      </div>
    );
  }
  const { totals } = data;
  const chart = data.series.map((p) => ({ label: new Intl.DateTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US", { month: "short", day: "numeric" }).format(p.date), revenue: p.revenue }));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("hello", { name: user?.name.split(" ")[0] ?? "" })}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></div>
        <Link href="/instructor/courses/new" className={buttonVariants({ className: "h-10 rounded-full px-5" })}><Plus /> {t("create")}</Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Users className="size-5" />} label={t("students")} value={formatNumber(totals.students, locale)} sub={isHttpMode ? undefined : t("demoNote")} />
        <StatCard icon={<DollarSign className="size-5" />} label={t("revenue")} value={formatCurrency(totals.revenue30, locale)} sub={t("revenueNote")} />
        <StatCard icon={<Star className="size-5" />} label={t("rating")} value={totals.rating ? formatNumber(Math.round(totals.rating * 10) / 10, locale) : "—"} />
        <StatCard icon={<BookOpen className="size-5" />} label={t("courses")} value={formatNumber(data.courses.length, locale)} sub={t("courseSplit", { published: totals.published, drafts: totals.drafts })} />
      </div>

      <section className="rounded-3xl border bg-card p-5 shadow-card" aria-labelledby="rev-title">
        <h2 id="rev-title" className="mb-4 font-bold">{t("earnings")}</h2>
        <div className="h-64 w-full" dir="ltr" role="img" aria-label={t("earningsAria", { total: formatCurrency(totals.revenue30, locale) })}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chart} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--primary)" stopOpacity={0.35} /><stop offset="95%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval={4} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }} formatter={(v) => [formatCurrency(Number(v), locale), ""]} separator="" />
              <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-3xl border bg-card p-5 shadow-card" aria-labelledby="top-title">
          <h2 id="top-title" className="mb-4 font-bold">{t("topCourses")}</h2>
          <ul className="divide-y">
            {data.top.map(({ course, students, revenue30 }) => (
              <li key={course.slug} className="flex items-center gap-3 py-3 text-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={course.thumbnail} alt="" className="aspect-video w-16 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{pick(course.title, locale)}</span><span className="text-xs text-muted-foreground">{t("studentsCount", { count: formatNumber(students, locale) })}</span></span>
                <span className="shrink-0 font-bold text-primary">{formatCurrency(revenue30, locale)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4 rounded-3xl border bg-card p-5 shadow-card" aria-labelledby="rev2-title">
          <div className="flex items-center justify-between"><h2 id="rev2-title" className="font-bold">{t("recentReviews")}</h2>
            <Link href="/instructor/questions" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><MessagesSquare className="size-4" /> {t("openQuestions", { count: data.openQuestions })}</Link></div>
          {data.recentReviews.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t("noReviews")}</p>}
          <ul className="space-y-3">
            {data.recentReviews.map((r) => (
              <li key={r.id} className="rounded-2xl bg-muted/50 p-3 text-sm">
                <div className="flex items-center justify-between"><span className="font-semibold">{pick(r.author, locale)}</span><span className="text-xs text-muted-foreground">{formatDate(r.date, locale)}</span></div>
                <RatingStars value={r.rating} className="size-3.5" />
                <p className="mt-1 text-muted-foreground">{pick(r.comment, locale)}</p>
                <p className="mt-1 truncate text-xs text-primary">{pick(r.courseTitle, locale)}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
