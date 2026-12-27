"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Clock, RotateCcw, Trophy, XCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCourse } from "@/lib/api/hooks";
import { studentApi } from "@/lib/api/student";
import { useAction, useQuiz, useUserData } from "@/lib/api/student-hooks";
import { useIdempotencyKey } from "@/lib/api/use-idempotency-key";
import { PASS_MARK } from "@/lib/learning/gamification";
import { courseProgress, isEnrolled } from "@/lib/learning/progress";
import { formatNumber, pick } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { RequireUser } from "@/components/student/require-user";
import { EmptyState } from "@/components/shared/empty-state";
import { LogoMark } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { cn } from "@/lib/utils";

type Phase = "intro" | "running" | "done";
const SECONDS_PER_QUESTION = 45;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function QuizInner({ slug }: { slug: string }) {
  const t = useTranslations("quiz");
  const locale = useLocale();
  const { data: course, isError } = useCourse(slug);
  const { data } = useUserData();
  const submit = useAction(studentApi.submitQuiz);
  const [phase, setPhase] = useState<Phase>("intro");
  const [answers, setAnswers] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [outcome, setOutcome] = useState<{ score: number; total: number; passed: boolean; answers: number[]; correct: number[] } | null>(null);
  const startedAt = useRef(0);
  const answersRef = useRef<number[]>([]);
  useEffect(() => { answersRef.current = answers; }, [answers]);

  // The server only serves the questions once the course is complete (before that the "locked" state below shows).
  const unlocked = !!course && !!data && isEnrolled(data, slug) && courseProgress(course, data).complete;
  const quiz = useQuiz(slug, unlocked);
  const questions = quiz.data?.questions ?? [];
  const limit = questions.length * SECONDS_PER_QUESTION;
  // One key per quiz run: the manual submit and the timer's auto-submit share it, and the in-flight flag stops both firing.
  const idem = useIdempotencyKey();
  const submitting = useRef(false);

  const finish = useCallback(async (given: number[]) => {
    if (!course || submitting.current) return;
    submitting.current = true;
    try {
      const filled = questions.map((_, k) => given[k] ?? -1);
      const res = await submit.run(slug, filled, Math.round((Date.now() - startedAt.current) / 1000), { idempotencyKey: idem.key() });
      setOutcome({ score: res.result.score, total: res.result.total, passed: res.result.passed, answers: filled, correct: res.result.correct });
      setPhase("done");
    } finally {
      submitting.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, slug, questions]);

  const start = () => { idem.reset(); setAnswers([]); setI(0); setOutcome(null); startedAt.current = Date.now(); setRemaining(limit); setPhase("running"); };

  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => {
      const left = limit - Math.floor((Date.now() - startedAt.current) / 1000);
      if (left <= 0) { clearInterval(id); void finish(answersRef.current); } else setRemaining(left);
    }, 1000);
    return () => clearInterval(id);
  }, [phase, limit, finish]);

  if (isError) return <div className="container-page py-20"><EmptyState title={t("notFound")} /></div>;
  if (!course || !data) return <div className="container-page max-w-2xl space-y-4 py-16"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-64 rounded-3xl" /></div>;

  const progress = courseProgress(course, data);
  if (!isEnrolled(data, slug) || !progress.complete) {
    return <div className="container-page py-20"><EmptyState title={t("lockedTitle")} description={t("lockedBody")} action={<Link href={`/learn/${slug}`} className={buttonVariants({ className: "rounded-full" })}>{t("continueLearning")}</Link>} /></div>;
  }

  if (quiz.isError) return <div className="container-page py-20"><EmptyState title={t("notFound")} /></div>;
  if (!quiz.data) return <div className="container-page max-w-2xl space-y-4 py-16"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-64 rounded-3xl" /></div>;
  if (questions.length === 0) {
    return <div className="container-page py-20"><EmptyState title={t("noQuizTitle")} description={t("noQuizBody")} action={<Link href={`/learn/${slug}`} className={buttonVariants({ className: "rounded-full" })}>{t("continueLearning")}</Link>} /></div>;
  }

  const attempts = data.quizAttempts.filter((a) => a.courseSlug === slug);
  const best = attempts.reduce((m, a) => Math.max(m, a.score), 0);
  const q = questions[i];

  return (
    <div className="min-h-dvh bg-background">
      <header className="flex h-14 items-center gap-3 border-b px-3 sm:px-5">
        <Link href={`/learn/${slug}`} aria-label={t("back")} className={buttonVariants({ variant: "ghost", size: "icon" })}><ArrowLeft className="rtl-flip" /></Link>
        <LogoMark className="h-6 text-primary" />
        <p className="min-w-0 flex-1 truncate text-sm font-bold">{pick(course.title, locale)}</p>
        <LocaleSwitcher /><ThemeToggle />
      </header>

      <div className="container-page max-w-2xl py-10">
        {phase === "intro" && (
          <div className="space-y-6 rounded-3xl border bg-card p-8 text-center shadow-card">
            <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-soft text-primary"><Trophy className="size-8" /></div>
            <div className="space-y-2"><h1 className="text-3xl font-extrabold">{t("title")}</h1><p className="text-muted-foreground">{t("intro", { count: questions.length, minutes: Math.ceil(limit / 60), pass: Math.round(PASS_MARK * 100) })}</p></div>
            {attempts.length > 0 && <p className="text-sm font-semibold text-primary">{t("best", { score: best, total: questions.length })}</p>}
            <Button size="lg" className="h-12 rounded-full px-10 text-base" onClick={start}>{attempts.length ? t("retry") : t("start")}</Button>
          </div>
        )}

        {phase === "running" && q && (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{t("questionOf", { n: i + 1, total: questions.length })}</span>
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold tabular-nums", remaining <= 30 ? "bg-destructive/10 text-destructive" : "bg-muted")} role="timer" aria-live="off"><Clock className="size-4" /> {mmss(remaining)}</span>
            </div>
            <Progress value={((i + 1) / questions.length) * 100} aria-label={t("questionOf", { n: i + 1, total: questions.length })} />
            <fieldset className="space-y-4 rounded-3xl border bg-card p-6 shadow-card">
              <legend className="mb-2 text-xl font-bold leading-snug">{pick(q.q, locale)}</legend>
              <div className="space-y-3" role="radiogroup">
                {q.options.map((o, k) => {
                  const on = answers[i] === k;
                  return (
                    <label key={k} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40", on ? "border-primary bg-brand-soft" : "hover:bg-muted")}>
                      <input type="radio" name={q.id} className="sr-only" checked={on} onChange={() => setAnswers((a) => { const n = [...a]; n[i] = k; return n; })} />
                      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold", on ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{String.fromCharCode(65 + k)}</span>
                      <span className="flex-1">{pick(o, locale)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="flex justify-between gap-3">
              <Button variant="outline" className="rounded-full" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft className="rtl-flip" /> {t("previous")}</Button>
              {i < questions.length - 1
                ? <Button className="rounded-full" onClick={() => setI(i + 1)} disabled={answers[i] === undefined}>{t("next")} <ArrowRight className="rtl-flip" /></Button>
                : <Button className="rounded-full" disabled={answers[i] === undefined || submit.isPending} onClick={() => void finish(answers)}>{submit.isPending ? t("grading") : t("finish")}</Button>}
            </div>
          </div>
        )}

        {phase === "done" && outcome && (
          <div className="space-y-8">
            <div className={cn("space-y-4 rounded-3xl border p-8 text-center shadow-card", outcome.passed ? "border-success/30 bg-success/10" : "bg-card")} role="status">
              <div className={cn("mx-auto grid size-16 place-items-center rounded-full", outcome.passed ? "bg-success text-white" : "bg-muted text-muted-foreground")}>{outcome.passed ? <Trophy className="size-8" /> : <RotateCcw className="size-8" />}</div>
              <h1 className="text-3xl font-extrabold">{outcome.passed ? t("passed") : t("failed")}</h1>
              <p className="text-5xl font-extrabold text-primary" dir="ltr">{formatNumber(outcome.score, locale)}<span className="text-2xl text-muted-foreground">/{formatNumber(outcome.total, locale)}</span></p>
              <p className="text-muted-foreground">{outcome.passed ? t("passedBody") : t("failedBody", { pass: Math.round(PASS_MARK * 100) })}</p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button className="rounded-full" variant={outcome.passed ? "outline" : "default"} onClick={start}><RotateCcw /> {t("retry")}</Button>
                {data.certificates.some((c) => c.courseSlug === slug)
                  ? <Link href={`/certificates/${data.certificates.find((c) => c.courseSlug === slug)!.id}`} className={buttonVariants({ className: "rounded-full" })}><Award /> {t("certificate")}</Link>
                  : <Link href="/my-courses" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>{t("back")}</Link>}
              </div>
            </div>
            <section aria-labelledby="review" className="space-y-3">
              <h2 id="review" className="text-xl font-bold">{t("review")}</h2>
              <ol className="space-y-3">
                {questions.map((qq, k) => {
                  const given = outcome.answers[k];
                  const answer = outcome.correct[k];
                  const right = given === answer;
                  return (
                    <li key={qq.id} className="space-y-2 rounded-2xl border bg-card p-4">
                      <p className="flex gap-2 font-semibold">{right ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success-ink" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />}{pick(qq.q, locale)}</p>
                      <p className="ps-7 text-sm"><span className="text-muted-foreground">{t("yourAnswer")}: </span>{given >= 0 ? pick(qq.options[given], locale) : t("unanswered")}</p>
                      {!right && <p className="ps-7 text-sm text-success-ink"><span className="font-semibold">{t("correct")}: </span>{pick(qq.options[answer], locale)}</p>}
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export function QuizPage({ slug }: { slug: string }) {
  return <RequireUser><QuizInner slug={slug} /></RequireUser>;
}
