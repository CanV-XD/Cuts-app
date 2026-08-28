import {
  CutsProject,
  CutsVideoClip,
  CutsTextClip,
  CutsAudioClip,
} from "../types";

import { applyClipUpdate } from "./clipEngineCore";

const MIN_DURATION = 0.1;

// =========================
// VIDEO
// =========================

export function trimVideoClip(
  project: CutsProject,
  clip: CutsVideoClip,
  newTimelineStart: number,
  newTimelineEnd: number,
  isLeftHandle: boolean
): CutsProject {
  console.log("VIDEO TRIM", {
  isLeftHandle,
  clipStart: clip.start,
  clipEnd: clip.end,
  timelineStart: clip.timelineStart,
  timelineEnd: clip.timelineEnd,
  newTimelineStart,
  newTimelineEnd,
});

  let start = clip.start;
  let end = clip.end;

  let timelineStart = clip.timelineStart;
  let timelineEnd = clip.timelineEnd;

  if (isLeftHandle) {

    const desiredDelta =
      clip.timelineStart - newTimelineStart;

    if (desiredDelta >= 0) {
      // EXTEND LEFT
      const available = clip.start - (clip.minStart ?? 0);
      const actualDelta = Math.min(desiredDelta, available);
      console.log("LEFT EXTEND", {
    desiredDelta,
    available,
    actualDelta,
});

      start = clip.start - actualDelta;
      timelineStart = clip.timelineStart - actualDelta;

    } else {
      // TRIM LEFT
      const trimAmount = -desiredDelta;

      start = clip.start + trimAmount;
      timelineStart = clip.timelineStart + trimAmount;
    }

  } else {

    const desiredDelta =
      newTimelineEnd - clip.timelineEnd;

    if (desiredDelta >= 0) {
      // EXTEND RIGHT
      const asset = project.assets.find(a => a.id === clip.assetId);
      const available = (clip.maxEnd ?? asset?.duration ?? clip.end) - clip.end;

      const actualDelta = Math.min(desiredDelta, available);

      end = clip.end + actualDelta;
      timelineEnd = clip.timelineEnd + actualDelta;

    } else {
      // TRIM RIGHT
      const trimAmount = -desiredDelta;

      end = clip.end - trimAmount;
      timelineEnd = clip.timelineEnd - trimAmount;
    }
  }

  // keep minimum duration
  if (end - start < MIN_DURATION) {
    if (isLeftHandle) {
      start = end - MIN_DURATION;
      timelineStart = timelineEnd - MIN_DURATION;
    } else {
      end = start + MIN_DURATION;
      timelineEnd = timelineStart + MIN_DURATION;
    }
  }
  console.log('TRIM', { clipStart: clip.start, clipEnd: clip.end, newTimelineStart, newTimelineEnd, });
  console.log({
  start: clip.start,
  end: clip.end,
  timelineStart: clip.timelineStart,
  timelineEnd: clip.timelineEnd,
});
console.log({
    start,
    timelineStart,
});

  return applyClipUpdate(project, {
    ...clip,
    start,
    end,
    timelineStart,
    timelineEnd,
  });
}


// =========================
// TEXT
// =========================

export function trimTextClip(
  project: CutsProject,
  clip: CutsTextClip,
  newTimelineStart: number,
  newTimelineEnd: number,
): CutsProject {

  return applyClipUpdate(project, {
    ...clip,
    timelineStart: Math.max(0, newTimelineStart),
    timelineEnd: Math.max(
      newTimelineStart + MIN_DURATION,
      newTimelineEnd
    ),
  });
}


// =========================
// AUDIO
// =========================

export function trimAudioClip(
  project: CutsProject,
  clip: CutsAudioClip,
  newTimelineStart: number,
  newTimelineEnd: number,
  isLeftHandle: boolean
): CutsProject {

  let start = clip.start;
  let end = clip.end;

  let timelineStart = clip.timelineStart;
  let timelineEnd = clip.timelineEnd;

  if (isLeftHandle) {
    const desiredDelta = clip.timelineStart - newTimelineStart;

    if (desiredDelta >= 0) {

      // =========================
      // EXTEND LEFT
      // Recover hidden source
      // =========================

      const available = Math.max(0, clip.start - (clip.minStart ?? 0));

      const actualDelta = Math.min(desiredDelta, available);

      start = clip.start - actualDelta;
      timelineStart = clip.timelineStart - actualDelta;
    } else {
      // =========================
      // TRIM LEFT
      // Remove beginning audio
      // =========================

      const trimAmount = Math.min(-desiredDelta, end - start - MIN_DURATION);
      start = clip.start + trimAmount;
      timelineStart = clip.timelineStart + trimAmount;
    }
  } else {
    const desiredDelta = newTimelineEnd - clip.timelineEnd;

    if (desiredDelta >= 0) {

      // =========================
      // EXTEND RIGHT
      // Recover hidden source
      // =========================

      const asset = project.assets.find(a => a.id === clip.assetId);

      const maxEnd = clip.maxEnd ?? asset?.duration ?? clip.end;

      const available = Math.max(0, maxEnd - clip.end);

      const actualDelta = Math.min(desiredDelta, available);
      end = clip.end + actualDelta;
      timelineEnd = clip.timelineEnd + actualDelta;
    } else {
      // =========================
      // TRIM RIGHT
      // Remove ending audio
      // =========================

      const trimAmount = Math.min(-desiredDelta, end - start - MIN_DURATION);

      end = clip.end - trimAmount;
      timelineEnd = clip.timelineEnd - trimAmount;
    }
  }

  // =========================
  // Minimum duration protection
  // =========================

  if (end - start < MIN_DURATION) {
    if (isLeftHandle) {
      start =end - MIN_DURATION;
      timelineStart = timelineEnd - MIN_DURATION;
    } else {
      end =start + MIN_DURATION;
      timelineEnd = timelineStart + MIN_DURATION;
    }
  }


  // =========================
  // Final safety clamp
  // =========================

  timelineStart = Math.max(0, timelineStart);

  timelineEnd = Math.max(timelineStart + MIN_DURATION, timelineEnd);

  console.log("AUDIO TRIM", {
    clipStart: clip.start,
    clipEnd: clip.end,
    newTimelineStart,
    newTimelineEnd,
    start,
    end,
    timelineStart,
    timelineEnd,
  });

  return applyClipUpdate(project, {
    ...clip,
    start,
    end,
    timelineStart,
    timelineEnd,
  });
}