import { CutsProject, CutsTrack, TrackType } from "../types";

/* ============================================================
   ID Generator
   ============================================================ */

export function generateId(
  prefix: string
): string {
  return `${prefix}_${Date.now()}_${Math.random()
    .toString(36)
    .substring(2, 12)}_${Math.random()
    .toString(36)
    .substring(2, 8)}`;
}

export function createTrackId(): string {
  return generateId("track");
}


export function createClipId(): string {
  return generateId("clip");
}


export function createAssetId(): string {
  return generateId("asset");
}

// helper for initial track name
function capitalizeTrackType(type: TrackType): string {
  return (
    type.charAt(0).toUpperCase() +
    type.slice(1)
  );
}
/* ============================================================
   Track Management
   ============================================================ */

export function addTrack(
  project: CutsProject,
  type: TrackType
): CutsProject {
  const trackNumber = project.tracks.filter(t => t.type === type).length + 1;
  const newTrack: CutsTrack = {
    id: createTrackId(),
    type,
    zIndex: project.tracks.filter(t => t.type == type).length,
    clips: [],
    name: `${type.charAt(0).toUpperCase()}${type.slice(1)} ${trackNumber}`,
    trackNumber,
  };

  return {
    ...project,
    tracks: [...project.tracks, newTrack],
  };
}

export function removeTrack(
  project: CutsProject,
  trackId: string
): CutsProject | null {
  const track = project.tracks.find(t => t.id === trackId);
  if (!track) return project;

  if (track.clips.length > 0) {
    console.warn("Cannot delete non-empty track");
    return null;
  }
  if (
    track.type === "video" &&
    project.tracks.filter(t => t.type === "video").length === 1
  ) {
    console.warn("Cannot delete the last video track");
    return null;
  }

  const updated = project.tracks.filter(t => t.id !== trackId);

  // re-index track number
  let counter = 1;
  const renumbered = updated.map(t => {
    if (t.type !== track.type) {
      return t;
    }
    const newTrackNumber = counter++;
  return {
    ...t,
    trackNumber: newTrackNumber,
    name: `${capitalizeTrackType(t.type)} ${newTrackNumber}`,
  };
});

  return {
    ...project,
    tracks: renumbered,
  };
}

export function canDeleteTrack(
  project: CutsProject,
  trackId: string
): boolean {
  const track = project.tracks.find(
    t => t.id === trackId
  );

  if (!track) return false;

  // Cannot delete last video track
  if (
    track.type === "video" &&
    project.tracks.filter(
      t => t.type === "video"
    ).length === 1
  ) {
    return false;
  }

  // Cannot delete track with clips
  if (track.clips.length > 0) {
    return false;
  }

  return true;
}

export function renameTrack(
  project: CutsProject,
  trackId: string,
  newName: string
): CutsProject {

  return {
    ...project,

    tracks: project.tracks.map(track =>
      track.id === trackId
        ? {
            ...track,
            name: newName,
          }
        : track
    ),
  };
}