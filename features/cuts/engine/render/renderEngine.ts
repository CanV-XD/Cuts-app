import { CutsProject, CutsVideoClip, CutsAsset } from "../types";

export type RenderFrame = {
  clip: CutsVideoClip;
  asset: CutsAsset;
  sourceTime: number; // time inside original clip
  timelineTime: number; // global playhead
};

export function getActiveRenderClip(
  project: CutsProject,
  playhead: number
): RenderFrame | null {
  let bestFrame: RenderFrame | null = null;
  let bestZIndex = -Infinity;

  for (const track of project.tracks) {
    for (const clip of track.clips) {
      if (clip.type !== "video") continue;

      const v = clip as CutsVideoClip;
      //const epsilon = 0.01;

      if (playhead >= v.timelineStart && playhead < v.timelineEnd) {
        const asset = project.assets.find(a => a.id === v.assetId);
        if (!asset) return null;

        const localTime = playhead - v.timelineStart;
        let sourceTime = v.start + localTime;
        sourceTime = Math.max(v.start, Math.min(sourceTime, v.end));

        const frame: RenderFrame = {
          clip: v,
          asset,
          timelineTime: playhead,
          sourceTime,
        };

        if (track.zIndex > bestZIndex) {
          bestZIndex = track.zIndex;
          bestFrame = frame;
        }
      }
    }
  }

  return bestFrame;
}