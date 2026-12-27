"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api";
import { errorText } from "@/lib/api/errors";
import { useInstructors } from "@/lib/api/hooks";
import { useIdempotencyKey } from "@/lib/api/use-idempotency-key";
import { useOnceAtATime } from "@/lib/hooks/use-once-at-a-time";
import { instructorApi } from "@/lib/api/instructor";
import { useCatalogAction, useCourseForEdit } from "@/lib/api/instructor-hooks";
import { draftFromCourse, emptyDraft, validateDraft, type Draft, type Issue, type Step } from "@/lib/builder/draft";
import { pick } from "@/lib/format";
import type { Course, CourseStatus } from "@/lib/schemas";
import { useSession } from "@/stores/session";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { BasicsStep, CurriculumStep, PricingStep, QuizStep } from "./builder/steps";
import { cn } from "@/lib/utils";

const STEPS: Step[] = ["basics", "curriculum", "quiz", "pricing"];

function BuilderForm({ initial, backHref, defaultInstructorId }: { initial?: Course; backHref: string; defaultInstructorId: string }) {
  const t = useTranslations("instructor.builder");
  const locale = useLocale();
  const router = useRouter();
  const user = useSession((s) => s.user);
  const realUser = useSession((s) => s.realUser);
  const { data: instructors } = useInstructors();
  const save = useCatalogAction(instructorApi.saveCourse, { handled: true });
  const e = useTranslations("errors");
  // New course: one key per identical request, so a retry/double click can't create two courses. A changed draft is a new request.
  const idem = useIdempotencyKey();
  const once = useOnceAtATime();
  const isAdmin = (realUser ?? user)?.role === "admin";
  const [draft, setDraft] = useState<Draft>(() => (initial ? draftFromCourse(initial) : emptyDraft(user?.instructorId ?? defaultInstructorId)));
  const [step, setStep] = useState<Step>("basics");
  const [tried, setTried] = useState(false);
  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const issuesFor = (level: "draft" | "publish") => validateDraft(draft, level);
  const issueSteps = new Set(issuesFor(tried ? "publish" : "draft").map((i) => i.step));
  const index = STEPS.indexOf(step);

  const showIssues = (issues: Issue[]) => { setTried(true); setStep(issues[0].step); toast.error(t("fixIssues", { count: issues.length })); };

  const persist = once(async (status: CourseStatus) => {
    const next = { ...draft, status };
    const issues = validateDraft(next, status === "published" ? "publish" : "draft");
    if (issues.length) { showIssues(issues); return; }
    const owner = instructors?.find((i) => i.id === next.instructorId);
    try {
      const course = await save.run(next, { slug: initial?.slug, creatorName: owner ? pick(owner.name, "en") : user?.name ?? "Instructor", idempotencyKey: initial ? undefined : idem.keyFor(JSON.stringify(next)) });
      idem.reset();
      toast.success(t(initial && status !== "draft" ? "savedChanges" : status === "published" ? "published" : "savedDraft", { title: pick(course.title, locale) }));
      router.push(backHref);
    } catch (err) {
      // The server runs the same checks: 422 `validation` lists `{ step, key }` pairs, shown exactly like the local ones.
      const issues = err instanceof ApiError && err.code === "validation" && Array.isArray(err.details)
        ? (err.details as Partial<Issue>[]).filter((d): d is Issue => !!d.step && !!d.key) : [];
      if (issues.length) showIssues(issues); else toast.error(errorText(e, err));
    }
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{initial ? t("editTitle") : t("newTitle")}</h1><p className="mt-1 text-muted-foreground">{t("subtitle")}</p></div>
        <Link href={backHref} className={buttonVariants({ variant: "ghost", className: "rounded-full" })}><ArrowLeft className="rtl-flip" /> {t("back")}</Link>
      </header>

      <nav aria-label={t("steps")} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {STEPS.map((s, i) => (
          <button key={s} type="button" onClick={() => setStep(s)} aria-current={s === step ? "step" : undefined}
            className={cn("flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition", s === step ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
            <span className={cn("grid size-5 place-items-center rounded-full text-[11px] font-bold", s === step ? "bg-primary-foreground text-primary" : issueSteps.has(s) ? "bg-destructive/15 text-destructive" : "bg-muted")}>{i + 1}</span>
            {t(`steps_${s}`)}
            {issueSteps.has(s) && s !== step && <span className="sr-only">{t("hasIssues")}</span>}
          </button>
        ))}
      </nav>

      <div className="rounded-3xl border bg-card p-5 shadow-card sm:p-7" data-testid={`step-${step}`}>
        {step === "basics" && <BasicsStep draft={draft} update={update} isAdmin={isAdmin} />}
        {step === "curriculum" && <CurriculumStep draft={draft} update={update} />}
        {step === "quiz" && <QuizStep draft={draft} update={update} />}
        {step === "pricing" && <PricingStep draft={draft} update={update} onJump={setStep} />}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" className="rounded-full" disabled={index === 0} onClick={() => setStep(STEPS[index - 1])}><ArrowLeft className="rtl-flip" /> {t("previous")}</Button>
        <div className="flex flex-wrap gap-2">
          {/* Editing keeps the course's current status; only brand-new courses start as drafts. */}
          <Button variant="secondary" className="rounded-full" disabled={save.isPending} onClick={() => persist(initial?.status ?? "draft")}>{t(initial && initial.status !== "draft" ? "saveChanges" : "saveDraft")}</Button>
          {index < STEPS.length - 1
            ? <Button className="rounded-full" onClick={() => setStep(STEPS[index + 1])}>{t("next")} <ArrowRight className="rtl-flip" /></Button>
            : <Button className="rounded-full" disabled={save.isPending} onClick={() => persist("published")}><Check /> {t("publish")}</Button>}
        </div>
      </footer>
    </div>
  );
}

/** Create (no slug) or edit (slug) a course. The admin area reuses this with its own `backHref`. */
export function CourseBuilder({ slug, backHref = "/instructor/courses" }: { slug?: string; backHref?: string }) {
  const t = useTranslations("instructor.builder");
  const user = useSession((s) => s.user);
  const { data, isPending, isError } = useCourseForEdit(slug);
  // A new course needs an owner. Instructors own their own; an admin has no instructor profile, so the draft starts with the
  // first real instructor (always one of the dropdown's options) instead of a name that may not exist on this server.
  const needsDefault = !slug && !user?.instructorId;
  const { data: instructors, isPending: loadingInstructors } = useInstructors();
  if (slug && isPending) return <div className="space-y-4"><Skeleton className="h-12 w-72" /><Skeleton className="h-96 rounded-3xl" /></div>;
  if (slug && (isError || !data)) return <EmptyState title={t("notFound")} action={<Link href={backHref} className={buttonVariants({ className: "rounded-full" })}>{t("back")}</Link>} />;
  if (needsDefault && loadingInstructors) return <div className="space-y-4"><Skeleton className="h-12 w-72" /><Skeleton className="h-96 rounded-3xl" /></div>;
  if (needsDefault && !instructors?.length) {
    return <EmptyState title={t("noInstructorTitle")} description={t("noInstructorBody")} action={<Link href="/admin/users" className={buttonVariants({ className: "rounded-full" })}>{t("noInstructorAction")}</Link>} />;
  }
  return <BuilderForm key={slug ?? "new"} initial={data} backHref={backHref} defaultInstructorId={instructors?.[0]?.id ?? ""} />;
}
