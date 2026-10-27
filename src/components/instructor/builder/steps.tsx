"use client";

import { useState } from "react";
import { FileVideo, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCategories, useInstructors } from "@/lib/api/hooks";
import { emptyL, uid, validateDraft, type Draft, type DraftSection } from "@/lib/builder/draft";
import { formatCurrency, pick } from "@/lib/format";
import type { Lesson, Level, QuizQuestion } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BiField, BiList, selectClass } from "./fields";
import { LessonDialog } from "./lesson-dialog";
import { SortableList } from "./sortable";
import { cn } from "@/lib/utils";

type StepProps = { draft: Draft; update: (patch: Partial<Draft>) => void };

export function BasicsStep({ draft, update, isAdmin }: StepProps & { isAdmin: boolean }) {
  const t = useTranslations("instructor.builder.basics");
  const locale = useLocale();
  const { data: categories } = useCategories();
  const { data: instructors } = useInstructors();
  return (
    <div className="space-y-6">
      {isAdmin && (
        <div className="space-y-2"><Label htmlFor="instructor">{t("instructor")}</Label>
          <select id="instructor" className={selectClass} value={draft.instructorId} onChange={(e) => update({ instructorId: e.target.value })}>{instructors?.map((i) => <option key={i.id} value={i.id}>{pick(i.name, locale)}</option>)}</select></div>
      )}
      <BiField id="title" label={t("title")} value={draft.title} onChange={(title) => update({ title })} />
      <BiField id="subtitle" label={t("subtitle")} value={draft.subtitle} onChange={(subtitle) => update({ subtitle })} />
      <BiField id="description" label={t("description")} value={draft.description} onChange={(description) => update({ description })} multiline rows={5} />
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="space-y-2"><Label htmlFor="category">{t("category")}</Label>
          <select id="category" className={selectClass} value={draft.category} onChange={(e) => update({ category: e.target.value })}>{categories?.map((c) => <option key={c.slug} value={c.slug}>{pick(c.name, locale)}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="level">{t("level")}</Label>
          <select id="level" className={selectClass} value={draft.level} onChange={(e) => update({ level: e.target.value as Level })}>{(["beginner", "intermediate", "advanced"] as const).map((l) => <option key={l} value={l}>{t(`levels.${l}`)}</option>)}</select></div>
        <div className="space-y-2"><Label htmlFor="language">{t("language")}</Label>
          <select id="language" className={selectClass} value={draft.language} onChange={(e) => update({ language: e.target.value as "en" | "ar" })}><option value="en">English</option><option value="ar">العربية</option></select></div>
      </div>
      <div className="space-y-2"><Label htmlFor="tags">{t("tags")}</Label>
        <Input id="tags" className="h-11" value={draft.tags.join(", ")} onChange={(e) => update({ tags: e.target.value.split(",").map((x) => x.trimStart()) })} placeholder="react, hooks, state" />
        <p className="text-xs text-muted-foreground">{t("tagsHint")}</p></div>
      <BiList id="outcomes" label={t("outcomes")} items={draft.outcomes} onChange={(outcomes) => update({ outcomes })} addLabel={t("addOutcome")} />
      <BiList id="requirements" label={t("requirements")} items={draft.requirements} onChange={(requirements) => update({ requirements })} addLabel={t("addRequirement")} />
    </div>
  );
}

const newLesson = (): Lesson => ({ id: uid("les"), title: emptyL(), durationSec: 600, video: { type: "youtube", id: "" }, preview: false });

export function CurriculumStep({ draft, update }: StepProps) {
  const t = useTranslations("instructor.builder.curriculum");
  const locale = useLocale();
  const [editing, setEditing] = useState<{ sectionId: string; lesson: Lesson; isNew: boolean } | null>(null);
  const setSection = (id: string, patch: Partial<DraftSection>) => update({ sections: draft.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) });

  const saveLesson = (l: Lesson) => {
    if (!editing) return;
    const s = draft.sections.find((x) => x.id === editing.sectionId)!;
    setSection(s.id, { lessons: editing.isNew ? [...s.lessons, l] : s.lessons.map((x) => (x.id === l.id ? l : x)) });
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      <SortableList items={draft.sections} onChange={(sections) => update({ sections })} handleLabel={(s, i) => t("moveSection", { n: i + 1 })} className="space-y-4">
        {(section, handle, si) => (
          <section className="rounded-3xl border bg-card p-4 shadow-card" aria-label={t("section", { n: si + 1 })} data-testid="section">
            <div className="flex items-center gap-2">
              {handle}
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("section", { n: si + 1 })}</span>
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <Input aria-label={`${t("sectionTitle", { n: si + 1 })} (English)`} placeholder={t("sectionPlaceholder")} value={section.title.en} onChange={(e) => setSection(section.id, { title: { ...section.title, en: e.target.value } })} className="h-10" dir="ltr" />
                <Input aria-label={`${t("sectionTitle", { n: si + 1 })} (العربية)`} value={section.title.ar} onChange={(e) => setSection(section.id, { title: { ...section.title, ar: e.target.value } })} className="h-10" dir="rtl" lang="ar" />
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label={t("removeSection", { n: si + 1 })} onClick={() => update({ sections: draft.sections.filter((s) => s.id !== section.id) })} disabled={draft.sections.length === 1}><Trash2 /></Button>
            </div>

            <SortableList items={section.lessons} onChange={(lessons) => setSection(section.id, { lessons })} handleLabel={(l, i) => t("moveLesson", { n: i + 1 })} className="mt-3 space-y-2">
              {(lesson, lessonHandle, li) => (
                <div className="flex items-center gap-2 rounded-2xl border bg-background p-2 ps-1" data-testid="lesson">
                  {lessonHandle}
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{li + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{pick(lesson.title.en || lesson.title.ar ? { en: lesson.title.en || lesson.title.ar, ar: lesson.title.ar || lesson.title.en } : { en: t("untitled"), ar: t("untitled") }, locale)}</span>
                  {lesson.video.type === "upload" ? <FileVideo className="size-4 text-primary" aria-label={t("upload")} /> : <Link2 className="size-4 text-muted-foreground" aria-label="YouTube" />}
                  <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">{Math.max(1, Math.round(lesson.durationSec / 60))} {t("min")}</span>
                  {lesson.preview && <span className="hidden rounded-md bg-success/15 px-1.5 py-0.5 text-[10px] font-bold text-success-ink sm:inline">{t("free")}</span>}
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t("editLesson", { n: li + 1 })} onClick={() => setEditing({ sectionId: section.id, lesson, isNew: false })}><Pencil /></Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t("removeLesson", { n: li + 1 })} onClick={() => setSection(section.id, { lessons: section.lessons.filter((x) => x.id !== lesson.id) })}><Trash2 /></Button>
                </div>
              )}
            </SortableList>
            <Button type="button" variant="outline" size="sm" className="mt-3 rounded-full" onClick={() => setEditing({ sectionId: section.id, lesson: newLesson(), isNew: true })}><Plus /> {t("addLesson")}</Button>
          </section>
        )}
      </SortableList>
      <Button type="button" variant="secondary" className="rounded-full" onClick={() => update({ sections: [...draft.sections, { id: uid("sec"), title: emptyL(), lessons: [] }] })}><Plus /> {t("addSection")}</Button>
      {editing && <LessonDialog key={editing.lesson.id} lesson={editing.lesson} onSave={saveLesson} onClose={() => setEditing(null)} />}
    </div>
  );
}

const newQuestion = (): QuizQuestion => ({ id: uid("q"), q: emptyL(), options: [emptyL(), emptyL(), emptyL(), emptyL()], answer: 0 });

export function QuizStep({ draft, update }: StepProps) {
  const t = useTranslations("instructor.builder.quiz");
  const setQ = (id: string, patch: Partial<QuizQuestion>) => update({ quiz: draft.quiz.map((q) => (q.id === id ? { ...q, ...patch } : q)) });
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">{t("hint")}</p>
      {draft.quiz.map((q, qi) => (
        <fieldset key={q.id} className="space-y-4 rounded-3xl border bg-card p-5 shadow-card" data-testid="quiz-question">
          <div className="flex items-center justify-between"><legend className="font-bold">{t("question", { n: qi + 1 })}</legend>
            <Button type="button" variant="ghost" size="icon" aria-label={t("remove", { n: qi + 1 })} onClick={() => update({ quiz: draft.quiz.filter((x) => x.id !== q.id) })}><Trash2 /></Button></div>
          <BiField id={`q-${q.id}`} label={t("text")} value={q.q} onChange={(v) => setQ(q.id, { q: v })} />
          <div className="space-y-3">
            <p className="text-sm font-medium">{t("options")} <span className="font-normal text-muted-foreground">({t("pickCorrect")})</span></p>
            {q.options.map((o, oi) => (
              <div key={oi} className={cn("flex items-center gap-3 rounded-2xl border p-2 ps-3", q.answer === oi && "border-success/50 bg-success/5")}>
                <input type="radio" name={`correct-${q.id}`} checked={q.answer === oi} onChange={() => setQ(q.id, { answer: oi })} aria-label={t("correct", { n: oi + 1 })} className="size-4 accent-[var(--primary)]" />
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <Input aria-label={`${t("option", { n: oi + 1 })} (English)`} value={o.en} onChange={(e) => setQ(q.id, { options: q.options.map((x, k) => (k === oi ? { ...x, en: e.target.value } : x)) })} className="h-10" dir="ltr" />
                  <Input aria-label={`${t("option", { n: oi + 1 })} (العربية)`} value={o.ar} onChange={(e) => setQ(q.id, { options: q.options.map((x, k) => (k === oi ? { ...x, ar: e.target.value } : x)) })} className="h-10" dir="rtl" lang="ar" />
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      ))}
      {draft.quiz.length < 10 && <Button type="button" variant="secondary" className="rounded-full" onClick={() => update({ quiz: [...draft.quiz, newQuestion()] })}><Plus /> {t("add")}</Button>}
    </div>
  );
}

export function PricingStep({ draft, update, onJump }: StepProps & { onJump: (step: "basics" | "curriculum" | "quiz" | "pricing") => void }) {
  const t = useTranslations("instructor.builder.pricing");
  const locale = useLocale();
  const issues = validateDraft(draft, "publish");
  const lessons = draft.sections.flatMap((s) => s.lessons);
  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="price">{t("price")}</Label><Input id="price" type="number" min={0} step="0.01" className="h-11" value={draft.price} onChange={(e) => update({ price: Number(e.target.value) })} /><p className="text-xs text-muted-foreground">{t("priceHint")}</p></div>
        <div className="space-y-2"><Label htmlFor="original">{t("original")}</Label><Input id="original" type="number" min={0} step="0.01" className="h-11" value={draft.originalPrice ?? ""} onChange={(e) => update({ originalPrice: e.target.value === "" ? undefined : Number(e.target.value) })} /><p className="text-xs text-muted-foreground">{t("originalHint")}</p></div>
      </div>
      <dl className="grid grid-cols-3 gap-3 rounded-3xl border bg-card p-5 text-center shadow-card">
        <div><dt className="text-xs text-muted-foreground">{t("lessons")}</dt><dd className="text-2xl font-extrabold text-primary">{lessons.length}</dd></div>
        <div><dt className="text-xs text-muted-foreground">{t("duration")}</dt><dd className="text-2xl font-extrabold text-primary">{Math.round(lessons.reduce((n, l) => n + l.durationSec, 0) / 60)} {t("min")}</dd></div>
        <div><dt className="text-xs text-muted-foreground">{t("youGet")}</dt><dd className="text-2xl font-extrabold text-primary">{formatCurrency(draft.price * 0.85, locale)}</dd></div>
      </dl>
      <section aria-labelledby="checklist" className="space-y-3 rounded-3xl border bg-card p-5 shadow-card">
        <h2 id="checklist" className="font-bold">{t("checklist")}</h2>
        {issues.length === 0 ? <p role="status" className="text-sm font-medium text-success-ink">{t("ready")}</p> : (
          <ul className="space-y-2">{issues.map((i) => <li key={`${i.step}-${i.key}`} className="flex items-center justify-between gap-3 text-sm"><span className="text-destructive">{t(`issues.${i.key}`)}</span><Button type="button" variant="link" size="sm" onClick={() => onJump(i.step)}>{t("fix")}</Button></li>)}</ul>
        )}
      </section>
    </div>
  );
}
