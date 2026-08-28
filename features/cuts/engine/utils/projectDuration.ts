import { CutsProject } from "../types";

export function getTimelineDuration(project: CutsProject): number {
  let maxDuration = 0;

  project.tracks.forEach(track => {
    track.clips.forEach(clip => {

      if (clip.timelineEnd > maxDuration) {
        maxDuration = clip.timelineEnd;
      }

    });
  });

  return maxDuration;
}