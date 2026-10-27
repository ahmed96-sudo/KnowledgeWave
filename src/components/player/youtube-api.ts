/** Minimal typings for the parts of the YouTube IFrame API the player uses. */
export type YTPlayer = {
  getCurrentTime(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  destroy(): void;
};
type YTEvent = { data: number };
type YTConstructor = new (
  el: HTMLElement,
  opts: {
    videoId: string;
    width?: string;
    height?: string;
    playerVars?: Record<string, string | number>;
    events?: { onReady?: () => void; onStateChange?: (e: YTEvent) => void; onError?: () => void };
  },
) => YTPlayer;

declare global {
  interface Window {
    YT?: { Player: YTConstructor };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2 } as const;

let loading: Promise<void> | null = null;

/** Loads the IFrame API once. The script tag is created imperatively, never rendered by React. */
export function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previous?.(); resolve(); };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => { loading = null; reject(new Error("YouTube API blocked")); };
    document.head.appendChild(s);
  });
  return loading;
}
