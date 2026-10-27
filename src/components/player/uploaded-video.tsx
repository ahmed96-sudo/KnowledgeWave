"use client";

import { useEffect, useRef, useState } from "react";
import { FileVideo, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { getVideoBlob } from "@/lib/storage/video-store";
import type { PlayerProps } from "./types";
import type { VideoSource } from "@/lib/schemas";

type UploadSource = Extract<VideoSource, { type: "upload" }>;

/** Instructor-uploaded MP4, played from the mock IndexedDB store. Same contract as the YouTube player. */
export function UploadedVideo({ source, resumeAt, autoplay, controlsRef, onTick, onEnded }: PlayerProps & { source: UploadSource }) {
  const t = useTranslations("player");
  const video = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  const lastSecond = useRef(-1);

  useEffect(() => {
    let objectUrl: string | undefined;
    let cancelled = false;
    getVideoBlob(source.assetId).then((blob) => {
      if (cancelled) return;
      if (!blob) return setUrl(null);
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(() => !cancelled && setUrl(null));
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [source.assetId]);

  useEffect(() => {
    controlsRef.current = {
      getTime: () => video.current?.currentTime ?? 0,
      seekTo: (sec) => { if (video.current) video.current.currentTime = sec; },
    };
    return () => { controlsRef.current = null; };
  }, [controlsRef, url]);

  if (url === undefined) return <div className="grid aspect-video place-items-center rounded-2xl bg-black text-white/80"><Loader2 className="size-8 animate-spin" /></div>;
  if (url === null) {
    return (
      <div className="grid aspect-video place-items-center rounded-2xl bg-muted p-6 text-center">
        <div className="space-y-2"><FileVideo className="mx-auto size-8 text-muted-foreground" /><p className="font-semibold">{t("missingTitle")}</p><p className="max-w-sm text-sm text-muted-foreground">{t("missingBody")}</p></div>
      </div>
    );
  }
  return (
    <video
      ref={video}
      src={url}
      controls
      playsInline
      autoPlay={autoplay}
      className="aspect-video w-full rounded-2xl bg-black"
      onLoadedMetadata={(e) => { if (resumeAt > 5) e.currentTarget.currentTime = resumeAt; }}
      onTimeUpdate={(e) => {
        const s = Math.floor(e.currentTarget.currentTime);
        if (s !== lastSecond.current) { lastSecond.current = s; onTick(s); }
      }}
      onEnded={onEnded}
    />
  );
}
