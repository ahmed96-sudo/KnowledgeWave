"use client";

import { useEffect } from "react";
import { Award, Clock, Flame, Zap } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useRecommended } from "@/lib/api/hooks";
import { useUserData } from "@/lib/api/student-hooks";
import { formatNumber } from "@/lib/format";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { CourseGrid } from "@/components/course/course-grid";
import { ActivityChart } from "./activity-chart";
import { BadgesGrid } from "./badges-grid";
import { ContinueLearning } from "./continue-learning";
import { LeaderboardCard } from "./leaderboard-card";
import { StatCard } from "./stat-card";
import { WeeklyGoal } from "./weekly-goal";
import { useCoursesBySlugs } from "@/lib/api/hooks";

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <Skeleton className="h-12 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}</div>
      <Skeleton className="h-56 rounded-3xl" />
    </div>
  );
}

export function StudentDashboard() {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const { data, stats, user, isPending } = useUserData();
  const enrolled = data?.enrollments.map((e) => e.slug) ?? [];
  const { data: enrolledCourses } = useCoursesBySlugs(enrolled);
  const viewed = [...new Set((enrolledCourses ?? []).map((c) => c.category))];
  const { data: recommended } = useRecommended({ viewedCategories: viewed, excludeSlugs: enrolled, limit: 3 });

  const router = useRouter();
  const role = user?.role;
  useEffect(() => {
    if (role === "admin") router.replace("/admin");
    else if (role === "instructor") router.replace("/instructor");
  }, [role, router]);
  if (role && role !== "student") return <DashboardSkeleton />;
  if (isPending || !data || !stats || !user) return <DashboardSkeleton />;

  const firstName = user.name.split(" ")[0];
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("hello", { name: firstName })}</h1>
        <p className="text-muted-foreground">{stats.activeToday ? t("subtitleActive") : t("subtitleIdle")}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Zap className="size-5" />} label={t("stats.level", { level: stats.level })} value={<span dir="ltr">{formatNumber(stats.xp, locale)} <span className="text-base font-semibold text-muted-foreground">XP</span></span>}>
          <Progress value={stats.percent} className="mt-3" aria-label={t("stats.toNext", { xp: stats.next - stats.xp, level: stats.level + 1 })} />
          <p className="mt-2 text-xs text-muted-foreground">{t("stats.toNext", { xp: formatNumber(stats.next - stats.xp, locale), level: stats.level + 1 })}</p>
        </StatCard>
        <StatCard icon={<Flame className="size-5" />} label={t("stats.streak")} value={t("stats.days", { count: stats.streak })} sub={t("stats.best", { count: stats.bestStreak })} />
        <StatCard icon={<Clock className="size-5" />} label={t("stats.time")} value={t("stats.minutes", { count: stats.minutesLearned })} sub={t("stats.lessons", { count: stats.lessonsDone })} />
        <StatCard icon={<Award className="size-5" />} label={t("stats.certificates")} value={formatNumber(stats.coursesCompleted, locale)} sub={t("stats.enrolled", { count: data.enrollments.length })} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <ContinueLearning data={data} />
        <WeeklyGoal done={stats.weeklyLessons} goal={data.settings.weeklyGoal} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <ActivityChart activity={data.activity} />
        <LeaderboardCard userId={user.id} name={user.name.split(" ")[0]} weeklyXp={stats.weeklyXp} />
      </div>

      <BadgesGrid unlocked={data.badges} />

      <section className="space-y-4" aria-labelledby="rec-title">
        <div className="flex items-end justify-between">
          <h2 id="rec-title" className="text-xl font-bold">{t("recommended")}</h2>
          <Link href="/courses" className="text-sm font-semibold text-primary hover:underline">{t("browseAll")}</Link>
        </div>
        <CourseGrid courses={recommended} loading={!recommended} skeletons={3} />
      </section>
    </div>
  );
}
