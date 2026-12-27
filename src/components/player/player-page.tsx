"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Award, Check, CheckCircle2, ClipboardCheck, Keyboard, MonitorPlay, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { useCourse } from "@/lib/api/hooks";
import { studentApi } from "@/lib/api/student";
import { useAction, useQuiz, useUserData } from "@/lib/api/student-hooks";
import { newKey } from "@/lib/api/use-idempotency-key";
import { adjacentLessons, courseProgress, isEnrolled, lessonsOf } from "@/lib/learning/progress";
import { formatPrice, pick } from "@/lib/format";
import type { Course, Lesson, UserData } from "@/lib/schemas";
import { useCart } from "@/stores/cart";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogoMark } from "@/components/layout/logo";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { RequireUser } from "@/components/student/require-user";
import { ReviewDialog } from "@/components/student/review-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { CurriculumSidebar } from "./curriculum-sidebar";
import { LessonPlayer } from "./lesson-player";
import { NotesPanel } from "./notes-panel";
import { QaPanel } from "./qa-panel";
import { ResourcesPanel } from "./resources-panel";
import type { PlayerControls } from "./types";
import { cn } from "@/lib/utils";

function PlayerSkeleton() {
  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-4"><Skeleton className="aspect-video w-full rounded-2xl" /><Skeleton className="h-10 w-2/3" /><Skeleton className="h-40 rounded-3xl" /></div>
      <Skeleton className="h-96 rounded-3xl" />
    </div>
  );
}

function EnrollGate({ course }: { course: Course }) {
  const t = useTranslations("player.gate");
  const locale = useLocale();
  const router = useRouter();
  const { add } = useCart();
  const enroll = useAction(studentApi.enroll);
  const price = formatPrice(course.price, locale);
  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-16">
      <div className="max-w-lg space-y-5 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={course.thumbnail} alt="" className="mx-auto aspect-video w-full max-w-sm rounded-3xl object-cover shadow-card" />
        <h1 className="text-2xl font-extrabold">{pick(course.title, locale)}</h1>
        <p className="text-muted-foreground">{t("body")}</p>
        {price ? (
          <Button size="lg" className="h-12 rounded-full px-8" onClick={() => { add(course.slug); router.push("/checkout"); }}>{t("buy", { price })}</Button>
        ) : (
          <Button size="lg" className="h-12 rounded-full px-8" disabled={enroll.isPending} onClick={async () => { await enroll.run([course.slug]); toast.success(t("enrolled")); router.replace(`/learn/${course.slug}`); }}>{t("enrollFree")}</Button>
        )}
        <div><Link href={`/courses/${course.slug}`} className="text-sm font-semibold text-primary hover:underline">{t("details")}</Link></div>
      </div>
    </div>
  );
}

const SHORTCUTS = [["N", "next"], ["P", "previous"], ["M", "complete"], ["T", "theater"], ["?", "help"]] as const;

function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("player.shortcuts");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>{t("title")}</DialogTitle><DialogDescription>{t("body")}</DialogDescription></DialogHeader>
        <dl className="space-y-2">
          {SHORTCUTS.map(([k, label]) => <div key={k} className="flex items-center justify-between text-sm"><dt>{t(label)}</dt><dd><kbd className="rounded-md border bg-muted px-2 py-0.5 font-mono text-xs font-bold">{k}</kbd></dd></div>)}
        </dl>
      </DialogContent>
    </Dialog>
  );
}

function CompletionDialog({ open, onOpenChange, course, certId, onReview }: { open: boolean; onOpenChange: (o: boolean) => void; course: Course; certId?: string; onReview: () => void }) {
  const t = useTranslations("player.complete");
  const quiz = useQuiz(course.slug, open);
  const hasQuiz = (quiz.data?.questions.length ?? 0) > 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="text-center sm:max-w-md">
        <DialogHeader className="items-center">
          <div className="mb-2 grid size-16 place-items-center rounded-full bg-success/15 text-success-ink"><Award className="size-8" /></div>
          <DialogTitle className="text-2xl">{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:flex-col sm:space-x-0">
          {hasQuiz && <Link href={`/learn/${course.slug}/quiz`} className={buttonVariants({ className: "h-11 rounded-full" })}><ClipboardCheck /> {t("quiz")}</Link>}
          {certId && <Link href={`/certificates/${certId}`} className={buttonVariants({ variant: "outline", className: "h-11 rounded-full" })}><Award /> {t("certificate")}</Link>}
          <Button variant="ghost" className="rounded-full" onClick={() => { onOpenChange(false); onReview(); }}><Star /> {t("review")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LessonView({ course, lesson, data }: { course: Course; lesson: Lesson; data: UserData }) {
  const t = useTranslations("player");
  const locale = useLocale();
  const router = useRouter();
  const controls = useRef<PlayerControls | null>(null);
  // Theater mode is a layout preference (wide video, sidebar below), remembered between lessons.
  const [theater, setTheaterState] = useState(() => { try { return localStorage.getItem("kw-theater") === "1"; } catch { return false; } });
  const setTheater = useCallback((next: boolean | ((v: boolean) => boolean)) => {
    setTheaterState((prev) => {
      const v = typeof next === "function" ? next(prev) : next;
      try { localStorage.setItem("kw-theater", v ? "1" : "0"); } catch { /* storage blocked */ }
      return v;
    });
  }, []);
  const [help, setHelp] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [completion, setCompletion] = useState<{ certId?: string } | null>(null);
  // Only read once on mount: set by "autoplay next lesson" navigation.
  const [autoplay] = useState(() => new URLSearchParams(window.location.search).get("play") === "1");
  const complete = useAction(studentApi.completeLesson);
  const save = useAction(studentApi.savePosition, { silent: true });

  const { prev, next, index } = adjacentLessons(course, lesson.id);
  const progress = courseProgress(course, data);
  const done = !!data.progress[lesson.id]?.completed;
  const resumeAt = data.progress[lesson.id]?.positionSec ?? 0;

  // Watch-time tracking: the player ticks once a second; flush to storage every 10s, on hide and on leave.
  const watched = useRef(0);
  const lastPos = useRef(resumeAt);
  const flush = useCallback(() => {
    if (watched.current === 0) return;
    const w = watched.current;
    watched.current = 0;
    // Each flush is its own intention, so it gets its own key; a network retry re-sends that key (watch time is additive).
    void save.run(course.slug, lesson.id, lastPos.current, w, { idempotencyKey: newKey() });
  }, [save, course.slug, lesson.id]);
  const flushRef = useRef(flush);
  useEffect(() => { flushRef.current = flush; });

  const onTick = useCallback((pos: number) => {
    lastPos.current = pos;
    watched.current += 1;
    if (watched.current >= 10) flushRef.current();
  }, []);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flushRef.current(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide as EventListener);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onHide as EventListener); flushRef.current(); };
  }, []);

  // The `M` key, the button and the end-of-video auto-complete can all fire together: only one request may run.
  const completing = useRef(false);
  const markComplete = useCallback(async (auto = false) => {
    if (completing.current) return;
    completing.current = true;
    try {
      flushRef.current();
      const res = await complete.run(course.slug, lesson.id);
      if (res.courseCompleted) { setCompletion({ certId: res.certificateId }); return; }
      if (auto && next && data.settings.autoplayNext) router.push(`/learn/${course.slug}/${next.id}?play=1`);
    } finally {
      completing.current = false;
    }
  }, [complete, course.slug, lesson.id, next, data.settings.autoplayNext, router]);

  const go = useCallback((l: Lesson | null) => { if (l) router.push(`/learn/${course.slug}/${l.id}`); }, [router, course.slug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest("input, textarea, select, [contenteditable='true']")) return;
      const k = e.key.toLowerCase();
      if (k === "n") go(next);
      else if (k === "p") go(prev);
      else if (k === "m" && !done) void markComplete();
      else if (k === "t") setTheater((v) => !v);
      else if (e.key === "?") setHelp(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, next, prev, done, markComplete, setTheater]);

  const title = pick(lesson.title, locale);
  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/90 px-3 backdrop-blur sm:px-5">
        <Link href="/my-courses" aria-label={t("back")} className={buttonVariants({ variant: "ghost", size: "icon" })}><ArrowLeft className="rtl-flip" /></Link>
        <LogoMark className="hidden h-6 text-primary sm:block" />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{pick(course.title, locale)}</p><p className="truncate text-xs text-muted-foreground">{t("lessonOf", { n: index + 1, total: progress.total })} · {title}</p></div>
        <span className="hidden rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-primary sm:inline">{progress.percent}%</span>
        <Button variant={theater ? "secondary" : "ghost"} size="icon" onClick={() => setTheater((v) => !v)} aria-pressed={theater} aria-label={t("theater")} title={`${t("theater")} (T)`} data-testid="theater-toggle" className="hidden sm:inline-flex"><MonitorPlay /></Button>
        <Button variant="ghost" size="icon" onClick={() => setHelp(true)} aria-label={t("shortcuts.title")} className="hidden sm:inline-flex"><Keyboard /></Button>
        <LocaleSwitcher /><ThemeToggle />
      </header>

      {/*
        Three grid areas. Normal: video + info on the left, sidebar on the right.
        Theater: the video spans the whole viewport on a black band, and info + sidebar sit below it.
        Only classes change, so the player keeps playing when you toggle.
      */}
      <div className="container-page grid gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_24rem]" data-theater={theater}>
        <div className={cn("min-w-0 lg:col-start-1 lg:row-start-1", theater && "relative -mt-6 w-screen bg-black lg:col-span-full start-1/2 -ms-[50vw]")}>
          <div className="mx-auto w-full" style={theater ? { maxWidth: "min(100%, calc((100dvh - 7rem) * 16 / 9))" } : undefined}>
            <LessonPlayer key={lesson.id} lesson={lesson} title={title} resumeAt={resumeAt} autoplay={autoplay} controlsRef={controls} onTick={onTick} onEnded={() => void markComplete(true)} />
          </div>
        </div>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl font-extrabold sm:text-2xl">{title}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" className="rounded-full" disabled={!prev} onClick={() => go(prev)}><ArrowLeft className="rtl-flip" /> {t("previous")}</Button>
              {done ? (
                <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-success/15 px-4 text-sm font-semibold text-success-ink"><CheckCircle2 className="size-4" /> {t("completed")}</span>
              ) : (
                <Button variant="secondary" className="rounded-full" disabled={complete.isPending} onClick={() => void markComplete()}><Check /> {t("markComplete")}</Button>
              )}
              <Button className="rounded-full" disabled={!next} onClick={() => go(next)}>{t("next")} <ArrowRight className="rtl-flip" /></Button>
            </div>
          </div>

          <Tabs defaultValue="overview">
            <TabsList className="h-auto flex-wrap rounded-2xl p-1">
              {(["overview", "notes", "resources", "qa"] as const).map((k) => <TabsTrigger key={k} value={k} className="rounded-xl px-4 py-1.5">{t(`tabs.${k}`)}</TabsTrigger>)}
            </TabsList>
            <div className="pt-5">
              <TabsContent value="overview" className="space-y-4">
                <p className="text-pretty leading-relaxed text-muted-foreground">{pick(course.description, locale)}</p>
                <ul className="grid gap-2 sm:grid-cols-2">{course.outcomes.map((o) => <li key={o.en} className="flex gap-2.5 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-success-ink" />{pick(o, locale)}</li>)}</ul>
                <p className="text-xs text-muted-foreground">{t("credit", { channel: course.credit.channel })}</p>
              </TabsContent>
              <TabsContent value="notes"><NotesPanel course={course} lesson={lesson} notes={data.notes} controls={controls} /></TabsContent>
              <TabsContent value="resources"><ResourcesPanel course={course} lesson={lesson} notes={data.notes} /></TabsContent>
              <TabsContent value="qa"><QaPanel slug={course.slug} lessonId={lesson.id} /></TabsContent>
            </div>
          </Tabs>
        </div>

        <div className={cn("min-w-0 lg:col-start-2", theater ? "lg:row-start-2" : "lg:row-span-2 lg:row-start-1")}>
          <CurriculumSidebar course={course} data={data} currentId={lesson.id} />
        </div>
      </div>

      <ShortcutsDialog open={help} onOpenChange={setHelp} />
      {completion && <CompletionDialog open onOpenChange={(o) => !o && setCompletion(null)} course={course} certId={completion.certId} onReview={() => setReviewing(true)} />}
      {reviewing && <ReviewDialog open onOpenChange={(o) => !o && setReviewing(false)} slug={course.slug} title={pick(course.title, locale)} existing={data.reviews[course.slug]} />}
    </div>
  );
}

function PlayerInner({ slug, lessonId }: { slug: string; lessonId?: string }) {
  const t = useTranslations("player");
  const router = useRouter();
  const { data: course, isError } = useCourse(slug);
  const { data } = useUserData();

  const enrolled = !!data && isEnrolled(data, slug);
  const target = course && data && enrolled && !lessonId ? courseProgress(course, data).resumeLessonId : undefined;
  useEffect(() => { if (target) router.replace(`/learn/${slug}/${target}`); }, [target, slug, router]);

  if (isError) return <div className="container-page py-20"><EmptyState title={t("notFound")} action={<Link href="/courses" className="font-semibold text-primary hover:underline">{t("backToCourses")}</Link>} /></div>;
  if (!course || !data) return <PlayerSkeleton />;
  if (!enrolled) return <EnrollGate course={course} />;
  const lesson = lessonId ? lessonsOf(course).find((l) => l.id === lessonId) : undefined;
  if (!lessonId) return <PlayerSkeleton />;
  if (!lesson) return <div className="container-page py-20"><EmptyState title={t("lessonNotFound")} action={<Link href={`/learn/${slug}`} className="font-semibold text-primary hover:underline">{t("backToCourse")}</Link>} /></div>;
  return <LessonView key={lesson.id} course={course} lesson={lesson} data={data} />;
}

export function PlayerPage({ slug, lessonId }: { slug: string; lessonId?: string }) {
  return <RequireUser fallback={<PlayerSkeleton />}><PlayerInner slug={slug} lessonId={lessonId} /></RequireUser>;
}
