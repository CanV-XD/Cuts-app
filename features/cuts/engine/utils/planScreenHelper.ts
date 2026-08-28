// planScreenHelper.ts
import { CutsProject } from "../types";

export function sanitizeFileName(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Keep completedShots in sync with real video clips.
 * - Uses timeline item.id (NOT projectId-index)
 * - Keeps an entry only if its clipId still exists on the video track
 * - Does NOT rebuild from filename index (that was wiping status)
 */
export function reconcileCompletedShots(project: CutsProject): CutsProject {
  if (!project.guidedPlan?.timeline?.length) {
    return project;
  }

  const videoTrack = project.tracks.find((t) => t.type === "video");
  const audioTrack = project.tracks.find((t) => t.type === "audio");
  const videoClipIds = new Set((videoTrack?.clips ?? []).map((c) => c.id));
  const audioClipIds = new Set((audioTrack?.clips ?? []).map((c) => c.id));

  const prev = project.guidedPlan.completedShots ?? {};
  const nextCompleted: NonNullable<
    NonNullable<CutsProject["guidedPlan"]>["completedShots"]
  > = {};

  for (const item of project.guidedPlan.timeline) {
    const id = item.id;
    if (!id) continue;

    const existing = prev[id];
    if (!existing) continue;

    // Check if any linked clip still exists on its track
    const videoClipExists =
      existing.video?.clipId && videoClipIds.has(existing.video.clipId);
    const audioClipExists =
      existing.audio?.clipId && audioClipIds.has(existing.audio.clipId);
    // Fallback for legacy `clipId` (could be video or audio)
    const legacyExists =
      existing.clipId &&
      (videoClipIds.has(existing.clipId) || audioClipIds.has(existing.clipId));

    if (videoClipExists || audioClipExists || legacyExists) {
      nextCompleted[id] = existing;
    }
  }

  // Compare to avoid unnecessary saves (optional)
  const prevKeys = Object.keys(prev).sort().join(",");
  const nextKeys = Object.keys(nextCompleted).sort().join(",");
  if (prevKeys === nextKeys) {
    let same = true;
    for (const key of Object.keys(nextCompleted)) {
      if (prev[key]?.clipId !== nextCompleted[key].clipId) {
        same = false;
        break;
      }
    }
    if (same) return project;
  }

  console.log("🟢 Reconcile by clipId + item.id (video & audio)", {
    completed: Object.keys(nextCompleted),
  });

  return {
    ...project,
    guidedPlan: {
      ...project.guidedPlan,
      completedShots: nextCompleted,
    },
  };
}

/**
 * Lay out video + audio clips in plan timeline order (item 0, 1, 2, …).
 * Uses item.id → completedShots[item.id].clipId (and assetId as fallback).
 * Also removes any duplicate clip ids on the same track.
 */
export function layoutGuidedVideoClips(project: CutsProject): CutsProject {
  if (!project.guidedPlan?.timeline?.length) {
    return project;
  }

  const completed = project.guidedPlan.completedShots ?? {};
  const assetsById = new Map(project.assets.map((a) => [a.id, a]));
  const timeline = project.guidedPlan.timeline;

  function layoutTrack(track: (typeof project.tracks)[number]) {
    const byId = new Map(track.clips.map((clip) => [clip.id, clip] as const));

    // 1) Clips that belong to guided shots, in plan order
    const ordered: typeof track.clips = [];
    for (const item of timeline) {
      const info = completed[item.id];
      if (!info) continue;

      const preferredId = track.type === "video"
        ? info.video?.clipId ?? info.clipId
        : info.audio?.clipId ?? info.clipId;

      // Prefer exact clipId match on this track
      let clip = preferredId ? byId.get(preferredId) : undefined;

      // Fallback: same asset on this track (useful when video + audio share asset metadata)
      if (!clip && info.assetId) {
        clip = track.clips.find(
          (c) => "assetId" in c && c.assetId === info.assetId
        );
      }

      if (clip) ordered.push(clip);
    }

    // 2) Everything else (manual / free clips) stays after the guided ones
    const guidedIds = new Set(ordered.map((c) => c.id));
    const extras = track.clips.filter((c) => !guidedIds.has(c.id));

    // 3) Dedupe + re-time
    let t = 0;
    const seen = new Set<string>();
    const relaid = [...ordered, ...extras]
      .filter((clip) => {
        if (seen.has(clip.id)) return false; // ← fixes duplicate key
        seen.add(clip.id);
        return true;
      })
      .map((clip) => {
        const span = clip.timelineEnd - clip.timelineStart;
        const asset =
          "assetId" in clip && clip.assetId
            ? assetsById.get(clip.assetId)
            : undefined;

        const duration = Math.max(
          0.01,
          span > 0.01 ? span : (asset?.duration ?? 0.01)
        );

        const next = {
          ...clip,
          timelineStart: t,
          timelineEnd: t + duration,
        };
        t += duration;
        return next;
      });

    return relaid;
  }

  return {
    ...project,
    tracks: project.tracks.map((track) => {
      if (track.type === "video" || track.type === "audio") {
        return { ...track, clips: layoutTrack(track) };
      }
      return track;
    }),
  };
}