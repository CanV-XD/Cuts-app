import {
  CutsProject,
  CutsVideoClip,
  CutsTextClip,
  CutsAudioClip,
} from "../types";

import { applyClipUpdate } from "./clipEngineCore";

/**
 * Find the closest position where the clip can be placed
 * without overlapping another clip on the same track.
 *
 * The clip is allowed to move freely along its track,
 * but it can never overlap another clip.
 */
function getLegalMoveStart(
  project: CutsProject,
  clipId: string,
  requestedStart: number,
): number {

  const track = project.tracks.find(track =>
    track.clips.some(clip => clip.id === clipId)
  );

  if (!track) {
    return Math.max(0, requestedStart);
  }

  const movingClip = track.clips.find(
    clip => clip.id === clipId
  );

  if (!movingClip) {
    return requestedStart;
  }

  const duration =
    movingClip.timelineEnd - movingClip.timelineStart;

  let newStart = Math.max(0, requestedStart);

  const movingRight =
    requestedStart > movingClip.timelineStart;

  const movingLeft =
    requestedStart < movingClip.timelineStart;

  const otherClips = track.clips
    .filter(other => other.id !== clipId)
    .sort(
      (a, b) =>
        a.timelineStart - b.timelineStart
    );

  for (const other of otherClips) {

    const newEnd =
      newStart + duration;

    const overlaps =
      newStart < other.timelineEnd &&
      newEnd > other.timelineStart;

    if (!overlaps) {
      continue;
    }

    if (movingRight) {

      newStart =
        other.timelineStart - duration;

    }

    else if (movingLeft) {

      newStart =
        other.timelineEnd;
    }

    /*
     * If the requested position is exactly
     * the current position, don't move it.
     */
    else {
      return movingClip.timelineStart;
    }

    newStart = Math.max(0, newStart);
  }

  return newStart;
}


/* =========================================================
   VIDEO
========================================================= */

export function moveVideoClip(
  project: CutsProject,
  clip: CutsVideoClip,
  newTimelineStart: number
): CutsProject {

  const duration =
    clip.timelineEnd -
    clip.timelineStart;

  const legalStart =
    getLegalMoveStart(
      project,
      clip.id,
      newTimelineStart
    );

  const newTimelineEnd =
    legalStart + duration;

  console.log("MOVE VIDEO CHECK", {
    clipId: clip.id,
    requestedStart: newTimelineStart,
    legalStart,
    newEnd: newTimelineEnd,
  });

  return applyClipUpdate(project, {
    ...clip,
    timelineStart: legalStart,
    timelineEnd: newTimelineEnd,
  });
}


/* =========================================================
   TEXT
========================================================= */

export function moveTextClip(
  project: CutsProject,
  clip: CutsTextClip,
  newStart: number,
): CutsProject {

  const duration =
    clip.timelineEnd -
    clip.timelineStart;

  const legalStart =
    getLegalMoveStart(
      project,
      clip.id,
      newStart
    );

  const newEnd =
    legalStart + duration;

  console.log("MOVE TEXT CHECK", {
    clipId: clip.id,
    requestedStart: newStart,
    legalStart,
    newEnd,
  });

  return {
    ...project,

    tracks:
      project.tracks.map(track => ({
        ...track,

        clips:
          track.clips.map(c => {

            if (c.id !== clip.id) {
              return c;
            }

            return {
              ...c,
              timelineStart: legalStart,
              timelineEnd: newEnd,
            };
          }),
      })),
  };
}


/* =========================================================
   AUDIO
========================================================= */

export function moveAudioClip(
  project: CutsProject,
  clip: CutsAudioClip,
  newTimelineStart: number
): CutsProject {

  const duration =
    clip.timelineEnd -
    clip.timelineStart;

  const legalStart =
    getLegalMoveStart(
      project,
      clip.id,
      newTimelineStart
    );

  const newTimelineEnd =
    legalStart + duration;

  console.log("MOVE AUDIO CHECK", {
    clipId: clip.id,
    requestedStart: newTimelineStart,
    legalStart,
    newEnd: newTimelineEnd,
  });

  return applyClipUpdate(project, {
    ...clip,
    timelineStart: legalStart,
    timelineEnd: newTimelineEnd,
  });
}