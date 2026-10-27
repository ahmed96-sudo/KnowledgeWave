"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { loadYouTubeApi, YT_STATE, type YTPlayer } from "./youtube-api";
import { VideoSourceView } from "./video-source-view";
import type { PlayerProps } from "./types";
import type { VideoSource } from "@/lib/schemas";

type YouTubeSource = Extract<VideoSource, { type: "youtube" }>;

/**
 * YouTube lesson via the IFrame API, so we get playback position and the "ended" event.
 * A lesson is a time range of a longer video (`start`/`end`); positions are reported relative to `start`.
 */
export function YouTubePlayer({ source, title, resumeAt, autoplay, controlsRef, onTick, onEnded }: PlayerProps & { source: YouTubeSource }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  // Latest callbacks without re-creating the player when the parent re-renders.
  const cb = useRef({ onTick, onEnded });
  useEffect(() => { cb.current = { onTick, onEnded }; });

  useEffect(() => {
    const start = source.start ?? 0;
    const end = source.end;
    let player: YTPlayer | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    let endedFired = false;

    const stopTimer = () => { clearInterval(timer); timer = undefined; };
    const fireEnded = () => { if (endedFired) return; endedFired = true; cb.current.onEnded(); };
    const startTimer = () => {
      stopTimer();
      timer = setInterval(() => {
        if (!player) return;
        const t = player.getCurrentTime();
        cb.current.onTick(Math.max(0, t - start));
        // The `end` parameter stops playback; this also catches it if the ENDED event is missed.
        if (end && t >= end - 0.5) fireEnded();
      }, 1000);
    };

    const failTimeout = setTimeout(() => { if (!cancelled && !player) setState("failed"); }, 8000);

    loadYouTubeApi().then(() => {
      if (cancelled || !host.current || !window.YT) return;
      // YouTube replaces this element with an iframe, so keep it out of React's tree.
      const mount = document.createElement("div");
      host.current.appendChild(mount);
      const resume = resumeAt > 5 ? Math.floor(resumeAt) : 0;
      player = new window.YT.Player(mount, {
        videoId: source.id,
        width: "100%",
        height: "100%",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, autoplay: autoplay ? 1 : 0, start: Math.floor(start + resume), ...(end ? { end } : {}) },
        events: {
          onReady: () => {
            clearTimeout(failTimeout);
            controlsRef.current = {
              getTime: () => Math.max(0, (player?.getCurrentTime() ?? 0) - start),
              seekTo: (sec) => player?.seekTo(start + sec, true),
            };
            setState("ready");
          },
          onStateChange: (e) => {
            if (e.data === YT_STATE.PLAYING) startTimer();
            else stopTimer();
            if (e.data === YT_STATE.ENDED) fireEnded();
          },
          onError: () => setState("failed"),
        },
      });
    }).catch(() => { if (!cancelled) setState("failed"); });

    return () => {
      cancelled = true;
      clearTimeout(failTimeout);
      stopTimer();
      controlsRef.current = null;
      player?.destroy();
    };
    // resumeAt / autoplay are initial values only; the parent re-keys this component per lesson.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.id, source.start, source.end]);

  if (state === "failed") return <FallbackPlayer source={source} title={title} />;
  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
      <div ref={host} className="absolute inset-0 [&_iframe]:size-full" />
      {state === "loading" && <div className="absolute inset-0 grid place-items-center text-white/80"><Loader2 className="size-8 animate-spin" /></div>}
    </div>
  );
}

/** If the IFrame API is blocked (ad blockers), fall back to a plain embed; progress must be marked manually. */
function FallbackPlayer({ source, title }: { source: YouTubeSource; title: string }) {
  const t = useTranslations("player");
  return (
    <div className="space-y-2">
      <VideoSourceView source={source} title={title} />
      <p className="rounded-xl bg-warning/10 px-3 py-2 text-xs text-warning-ink">{t("noTracking")}</p>
    </div>
  );
}
