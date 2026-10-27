"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Lesson } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { BiField } from "./fields";
import { VideoField } from "./video-field";

const valid = (l: Lesson) =>
  (l.title.en.trim() || l.title.ar.trim()) && l.durationSec > 0 && (l.video.type === "youtube" ? /^[\w-]{11}$/.test(l.video.id) : !!l.video.assetId);

export function LessonDialog({ lesson, onSave, onClose }: { lesson: Lesson; onSave: (l: Lesson) => void; onClose: () => void }) {
  const t = useTranslations("instructor.builder.lesson");
  const [draft, setDraft] = useState<Lesson>(lesson);
  const youtube = draft.video.type === "youtube";

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{t("title")}</DialogTitle><DialogDescription>{t("description")}</DialogDescription></DialogHeader>
        <div className="space-y-5">
          <BiField id="lesson-title" label={t("name")} value={draft.title} onChange={(title) => setDraft({ ...draft, title })} />
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("video")}</p>
            <VideoField value={draft.video} thumbnail={draft.thumbnail} durationSec={draft.durationSec}
              onChange={(p) => setDraft((d) => ({ ...d, video: p.video, durationSec: p.durationSec ?? d.durationSec, thumbnail: p.thumbnail ?? (p.video.type === "upload" ? d.thumbnail : undefined) }))} />
          </div>
          {youtube && (
            <div className="space-y-2">
              <Label htmlFor="lesson-minutes">{t("minutes")}</Label>
              <Input id="lesson-minutes" type="number" min={1} max={600} className="h-11 max-w-32" value={Math.max(1, Math.round(draft.durationSec / 60))} onChange={(e) => setDraft({ ...draft, durationSec: Math.max(1, Number(e.target.value) || 1) * 60 })} />
              <p className="text-xs text-muted-foreground">{t("minutesHint")}</p>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 rounded-2xl border p-4">
            <div><Label htmlFor="lesson-preview" className="font-semibold">{t("preview")}</Label><p className="text-sm text-muted-foreground">{t("previewHint")}</p></div>
            <Switch id="lesson-preview" checked={draft.preview} onCheckedChange={(v) => setDraft({ ...draft, preview: v })} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>{t("cancel")}</Button>
          <Button type="button" className="rounded-full" disabled={!valid(draft)} onClick={() => onSave(draft)}>{t("save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
