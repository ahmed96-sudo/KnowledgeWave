"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { isHttpMode } from "@/lib/api";
import { assetStreamUrl } from "@/lib/api/http/upload";
import { getVideoBlob } from "@/lib/storage/video-store";
import type { VideoSource } from "@/lib/schemas";

/**
 * Renders any VideoSource. YouTube is loaded only after a click (faster page, fewer third-party requests).
 * The `upload` branch (instructor MP4 from IndexedDB) arrives with the full player in phase 3.
 */
export function VideoSourceView({ source, poster, title }: { source: VideoSource; poster?: string; title: string }) {
  const t = useTranslations("player");
  const [playing, setPlaying] = useState(false);

  if (source.type === "upload") return <UploadedPreview assetId={source.assetId} />;

  const params = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1" });
  if (source.start) params.set("start", String(source.start));
  if (source.end) params.set("end", String(source.end));

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${source.id}?${params}`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 size-full" aria-label={t("play", { title })}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster ?? `https://img.youtube.com/vi/${source.id}/hqdefault.jpg`} alt="" className="size-full object-cover opacity-90 transition group-hover:opacity-100" />
          <span className="absolute inset-0 grid place-items-center bg-black/20">
            <span className="grid size-16 place-items-center rounded-full bg-white/95 text-primary shadow-xl transition group-hover:scale-110"><Play className="size-7 translate-x-0.5 fill-current rtl-flip" /></span>
          </span>
        </button>
      )}
    </div>
  );
}

/** Plain player for an uploaded preview lesson (the full player with progress tracking is in the lesson page). */
function UploadedPreview({ assetId }: { assetId: string }) {
  const t = useTranslations("player");
  const [blobUrl, setUrl] = useState<string | null | undefined>(undefined);
  const [streamFailed, setStreamFailed] = useState(false);
  const url = isHttpMode ? (streamFailed ? null : assetStreamUrl(assetId)) : blobUrl;
  useEffect(() => {
    if (isHttpMode) return;
    let objectUrl: string | undefined;
    let cancelled = false;
    getVideoBlob(assetId).then((blob) => { if (cancelled) return; if (!blob) return setUrl(null); objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); }).catch(() => !cancelled && setUrl(null));
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [assetId]);
  if (url === null) return <div className="grid aspect-video place-items-center rounded-2xl bg-muted p-6 text-center text-sm text-muted-foreground">{t("missingBody")}</div>;
  if (url === undefined) return <div className="aspect-video animate-pulse rounded-2xl bg-muted" />;
  return <video src={url} controls playsInline onError={() => { if (isHttpMode) setStreamFailed(true); }} className="aspect-video w-full rounded-2xl bg-black" />;
}
