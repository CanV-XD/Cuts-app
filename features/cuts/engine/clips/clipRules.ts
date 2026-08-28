import { CutsVideoClip } from "../types";

const MIN_DURATION = 0.3;

/* ============================================================
   Clip normalization
   ============================================================ */

export function normalizeClip(
  clip: CutsVideoClip
): CutsVideoClip {
  const duration = clip.timelineEnd - clip.timelineStart;

  const safeDuration = Math.max(duration, MIN_DURATION);

  return {
    ...clip,
    timelineEnd: clip.timelineStart + safeDuration,
  };
}

/* ============================================================
   Timeline overlap behaviour (CURRENT: allow free overlap)
   ============================================================ */

export type OverlapMode = "allow";

/**
 * IMPORTANT:
 * No automatic pushing or ripple edits yet.
 * We only maintain stable ordering.
 */
export function resolveOverlaps(
  clips: CutsVideoClip[],
  _movedClipId?: string,
  _mode: OverlapMode = "allow"
): CutsVideoClip[] {
  return [...clips].sort(
    (a, b) => a.timelineStart - b.timelineStart
  );
}