import type { MutableRefObject } from "react";

/** What every video implementation exposes to the page (notes jump to a time, etc.). Seconds are lesson-relative. */
export type PlayerControls = { getTime: () => number; seekTo: (sec: number) => void };

export type PlayerProps = {
  title: string;
  /** Saved position to resume from, in lesson seconds. */
  resumeAt: number;
  autoplay: boolean;
  controlsRef: MutableRefObject<PlayerControls | null>;
  /** Called about once a second while playing, with the lesson-relative position. */
  onTick: (positionSec: number) => void;
  onEnded: () => void;
};
