"use client";

import { Download, FileText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { downloadText } from "@/lib/download";
import { courseSheet, notesSheet } from "@/lib/learning/resources";
import type { Course, Lesson, Note } from "@/lib/schemas";
import { Button } from "@/components/ui/button";

/** Real downloads generated in the browser (Markdown), so they work in a live demo. */
export function ResourcesPanel({ course, lesson, notes }: { course: Course; lesson: Lesson; notes: Note[] }) {
  const t = useTranslations("player.resources");
  const locale = useLocale();
  const files = [
    { key: "outline", name: `${course.slug}-outline.md`, build: () => courseSheet(course, locale) },
    { key: "notes", name: `${lesson.id}-notes.md`, build: () => notesSheet(course, lesson, notes, locale) },
  ] as const;
  return (
    <ul className="space-y-3">
      {files.map((f) => (
        <li key={f.key} className="flex items-center gap-4 rounded-2xl border bg-card p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary"><FileText className="size-5" /></span>
          <div className="min-w-0 flex-1"><p className="font-semibold">{t(`${f.key}.title`)}</p><p className="text-sm text-muted-foreground">{t(`${f.key}.body`)}</p></div>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => downloadText(f.name, f.build())}><Download /> {t("download")}</Button>
        </li>
      ))}
    </ul>
  );
}
