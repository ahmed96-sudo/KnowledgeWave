"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileVideo, Link2, UploadCloud } from "lucide-react";
import { useTranslations } from "next-intl";
import { MAX_VIDEO_BYTES, parseYouTubeUrl, validateVideoFile, youtubeThumb } from "@/lib/builder/draft";
import { UploadError, uploadVideo } from "@/lib/storage/upload";
import type { VideoSource } from "@/lib/schemas";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type VideoPatch = { video: VideoSource; durationSec?: number; thumbnail?: string };

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(bytes > 10 * 1024 * 1024 ? 0 : 1)} MB`;

/** Pick a lesson's video: a YouTube link, or an MP4/WebM uploaded from the instructor's computer. */
export function VideoField({ value, thumbnail, durationSec, onChange }: { value: VideoSource; thumbnail?: string; durationSec: number; onChange: (p: VideoPatch) => void }) {
  const t = useTranslations("instructor.builder.video");
  const [mode, setMode] = useState<"youtube" | "upload">(value.type);
  const [link, setLink] = useState(value.type === "youtube" && value.id ? `https://youtu.be/${value.id}` : "");
  const [linkError, setLinkError] = useState(false);
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<null | "type" | "size" | "empty" | "failed">(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const onLink = (text: string) => {
    setLink(text);
    const parsed = parseYouTubeUrl(text);
    setLinkError(!!text.trim() && !parsed);
    if (parsed) onChange({ video: { type: "youtube", id: parsed.id, ...(parsed.start ? { start: parsed.start } : {}) } });
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const problem = validateVideoFile(f);
    if (problem) { setError(problem); return; }
    setError(null); setFile({ name: f.name, size: f.size }); setProgress(0);
    try {
      const r = await uploadVideo(f, setProgress);
      onChange({ video: { type: "upload", assetId: r.assetId, mimeType: r.mimeType }, durationSec: r.durationSec, thumbnail: r.thumbnail });
    } catch (err) {
      // The server re-checks type/size/empty; show the same message as the local check.
      setError(err instanceof UploadError ? err.reason : "failed"); setProgress(null);
    }
  };

  const uploaded = value.type === "upload" && value.assetId && progress === null ? true : progress === 100;

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-full bg-muted p-1" role="tablist" aria-label={t("source")}>
        {(["youtube", "upload"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium", mode === m ? "bg-card shadow-sm" : "text-muted-foreground")}>
            {m === "youtube" ? <Link2 className="size-4" /> : <UploadCloud className="size-4" />} {t(m)}
          </button>
        ))}
      </div>

      {mode === "youtube" ? (
        <div className="space-y-2">
          <Input value={link} onChange={(e) => onLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" aria-label={t("linkLabel")} aria-invalid={linkError} className="h-11" dir="ltr" />
          {linkError && <p role="alert" className="text-xs text-destructive">{t("invalidLink")}</p>}
          {value.type === "youtube" && value.id && !linkError && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={youtubeThumb(value.id)} alt="" className="aspect-video w-48 rounded-xl border object-cover" />
          )}
          <p className="text-xs text-muted-foreground">{t("linkHint")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void onFile(e.dataTransfer.files[0]); }}
            className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/40", drag ? "border-primary bg-brand-soft" : "hover:bg-muted/50")}>
            <input ref={input} type="file" accept="video/mp4,video/webm" className="sr-only" data-testid="video-file-input" onChange={(e) => void onFile(e.target.files?.[0])} />
            <UploadCloud className="size-8 text-primary" />
            <span className="font-semibold">{t("drop")}</span>
            <span className="text-xs text-muted-foreground">{t("limits", { size: mb(MAX_VIDEO_BYTES) })}</span>
          </label>
          {error && <p role="alert" className="text-sm text-destructive">{t(`errors.${error}`, { size: mb(MAX_VIDEO_BYTES) })}</p>}
          {progress !== null && progress < 100 && <div className="space-y-1.5"><Progress value={progress} aria-label={t("uploading")} /><p className="text-xs text-muted-foreground">{t("uploading")} {progress}%</p></div>}
          {uploaded && (
            <div className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-3 text-sm" role="status">
              {thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbnail} alt="" className="aspect-video w-24 rounded-lg object-cover" />
              ) : <FileVideo className="size-8 text-success-ink" />}
              <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 font-semibold"><CheckCircle2 className="size-4 text-success-ink" /> {t("uploaded")}</p><p className="truncate text-xs text-muted-foreground">{file ? `${file.name} · ${mb(file.size)} · ` : ""}{t("duration", { minutes: Math.max(1, Math.round(durationSec / 60)) })}</p></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
