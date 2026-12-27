"use client";

import { Award, CheckCircle2, ClipboardCheck, Lock, PlayCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useQuiz } from "@/lib/api/student-hooks";
import { courseProgress } from "@/lib/learning/progress";
import { clock } from "@/lib/learning/resources";
import { pick } from "@/lib/format";
import type { Course, UserData } from "@/lib/schemas";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function CurriculumSidebar({ course, data, currentId }: { course: Course; data: UserData; currentId: string }) {
  const t = useTranslations("player");
  const locale = useLocale();
  const p = courseProgress(course, data);
  const cert = data.certificates.find((c) => c.courseSlug === course.slug);
  // The server only reveals whether a quiz exists once every lesson is done, so the link appears (or not) after that.
  const quiz = useQuiz(course.slug, p.complete);
  const hasQuiz = (quiz.data?.questions.length ?? 0) > 0;
  const passed = data.quizAttempts.some((q) => q.courseSlug === course.slug && q.passed);

  return (
    <aside aria-label={t("curriculum")} className="overflow-hidden rounded-3xl border bg-card shadow-card lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
      <div className="space-y-2 border-b p-5">
        <h2 className="font-bold">{t("curriculum")}</h2>
        <Progress value={p.percent} aria-label={t("progress", { percent: p.percent })} />
        <p className="text-xs text-muted-foreground">{t("lessonsDone", { done: p.done, total: p.total })} · {p.percent}%</p>
      </div>
      <ol>
        {course.sections.map((s, si) => (
          <li key={s.id} className="border-b last:border-b-0">
            <p className="bg-muted/50 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">{si + 1}. {pick(s.title, locale)}</p>
            <ul>
              {s.lessons.map((l) => {
                const done = !!data.progress[l.id]?.completed;
                const current = l.id === currentId;
                return (
                  <li key={l.id}>
                    <Link href={`/learn/${course.slug}/${l.id}`} aria-current={current ? "page" : undefined}
                      className={cn("flex items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted", current && "bg-brand-soft font-semibold text-primary")}>
                      {done ? <CheckCircle2 className="size-4 shrink-0 text-success-ink" /> : current ? <PlayCircle className="size-4 shrink-0" /> : <span className="size-4 shrink-0 rounded-full border-2 border-border" />}
                      <span className="min-w-0 flex-1 truncate">{pick(l.title, locale)}</span>
                      <span className="tabular-nums text-xs text-muted-foreground">{clock(l.durationSec)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
        <li className="space-y-1 p-3">
          {p.complete ? (!hasQuiz ? null : (
            <Link href={`/learn/${course.slug}/quiz`} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold hover:bg-muted">
              <ClipboardCheck className="size-4 text-primary" /> <span className="flex-1">{t("quiz")}</span>{passed && <CheckCircle2 className="size-4 text-success-ink" />}
            </Link>
          )) : (
            <p className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted-foreground"><Lock className="size-4" /> <span>{t("quizLocked")}</span></p>
          )}
          {cert && <Link href={`/certificates/${cert.id}`} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold hover:bg-muted"><Award className="size-4 text-warning" /> {t("certificate")}</Link>}
        </li>
      </ol>
    </aside>
  );
}
