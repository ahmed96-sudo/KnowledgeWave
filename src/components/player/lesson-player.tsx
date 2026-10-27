"use client";

import type { Lesson } from "@/lib/schemas";
import type { PlayerProps } from "./types";
import { UploadedVideo } from "./uploaded-video";
import { YouTubePlayer } from "./youtube-player";

/** Picks the implementation for a lesson's video source. Re-key per lesson so each gets a fresh player. */
export function LessonPlayer({ lesson, ...props }: { lesson: Lesson } & PlayerProps) {
  const { video } = lesson;
  return video.type === "youtube" ? <YouTubePlayer source={video} {...props} /> : <UploadedVideo source={video} {...props} />;
}
