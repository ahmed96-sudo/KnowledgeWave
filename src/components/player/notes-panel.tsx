"use client";

import { useRef, useState } from "react";
import { Download, NotebookPen, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { studentApi } from "@/lib/api/student";
import { useAction } from "@/lib/api/student-hooks";
import { useIdempotencyKey } from "@/lib/api/use-idempotency-key";
import { downloadText } from "@/lib/download";
import { clock, notesSheet } from "@/lib/learning/resources";
import type { Course, Lesson, Note } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { PlayerControls } from "./types";

export function NotesPanel({ course, lesson, notes, controls }: { course: Course; lesson: Lesson; notes: Note[]; controls: React.RefObject<PlayerControls | null> }) {
  const t = useTranslations("player.notes");
  const locale = useLocale();
  const [text, setText] = useState("");
  const add = useAction(studentApi.addNote);
  // One key per draft: a double submit or retry re-sends it; editing the draft, success or an error starts a new intention.
  const idem = useIdempotencyKey();
  const posting = useRef(false);
  const del = useAction(studentApi.deleteNote);
  const mine = notes.filter((n) => n.lessonId === lesson.id).sort((a, b) => a.atSec - b.atSec);
  const at = () => Math.floor(controls.current?.getTime() ?? 0);

  const submit = async () => {
    if (!text.trim() || posting.current) return;
    posting.current = true;
    try {
      await add.run({ courseSlug: course.slug, lessonId: lesson.id, atSec: at(), text: text.trim() }, { idempotencyKey: idem.key() });
      setText("");
      toast.success(t("saved"));
    } finally {
      idem.reset(); // success or failure: the next submit is a new intention (the timestamp may differ, so the old key can't be reused)
      posting.current = false;
    }
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <Textarea value={text} onChange={(e) => { setText(e.target.value); idem.reset(); }} rows={3} placeholder={t("placeholder")} aria-label={t("label")}
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void submit(); }} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{t("hint", { time: clock(at()) })}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="rounded-full" disabled={mine.length === 0} onClick={() => downloadText(`${lesson.id}-notes.md`, notesSheet(course, lesson, notes, locale))}><Download /> {t("download")}</Button>
            <Button size="sm" className="rounded-full" onClick={submit} disabled={!text.trim() || add.isPending}><NotebookPen /> {t("add")}</Button>
          </div>
        </div>
      </div>
      {mine.length === 0 ? <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("empty")}</p> : (
        <ul className="space-y-2">
          {mine.map((n) => (
            <li key={n.id} className="flex items-start gap-3 rounded-2xl border bg-card p-3">
              <button type="button" onClick={() => controls.current?.seekTo(n.atSec)} className="rounded-lg bg-brand-soft px-2 py-1 text-xs font-bold tabular-nums text-primary hover:bg-accent" aria-label={t("jump", { time: clock(n.atSec) })}>{clock(n.atSec)}</button>
              <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm">{n.text}</p>
              <Button variant="ghost" size="icon-sm" onClick={() => del.run(n.id)} aria-label={t("delete")}><Trash2 /></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
