import { CutsProject, CutsClip, CutsVideoClip, } from "../types";

import { normalizeClip, resolveOverlaps, } from "./clipRules";


export function applyClipUpdate(
  project: CutsProject,
  updatedClip: CutsClip
): CutsProject {

  const tracks = project.tracks.map(track => {

    const updatedClips = track.clips.map(clip => {

      if (clip.id !== updatedClip.id) {
        return clip;
      }

      // Merge existing clip with the updated fields
      const merged = {
        ...clip,
        ...updatedClip,
      } as CutsClip;

      // Only video clips need normalization
      if (merged.type === "video") {
        return normalizeClip(merged as CutsVideoClip);
      }

      return merged;
    });

    // Only video tracks currently need overlap resolution
    if (track.type === "video") {
      return {
        ...track,
        clips: resolveOverlaps(updatedClips as CutsVideoClip[]),
      };
    }

    return {
      ...track,
      clips: updatedClips,
    };
  });

  // Recalculate project duration
  const duration = Math.max(
    10,
    ...tracks.flatMap(track =>
      track.clips.map(clip => clip.timelineEnd)
    )
  );

  return {
    ...project,
    tracks,
  };
}