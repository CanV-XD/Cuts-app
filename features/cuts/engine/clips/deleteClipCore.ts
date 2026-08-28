import { CutsProject } from "../types";

export function deleteClip(
  project: CutsProject,
  clipId: string
): CutsProject {

  const tracks = project.tracks.map(track => ({
    ...track,
    clips: track.clips.filter(c => c.id !== clipId),
  }));

  return {
    ...project,
    tracks,
  };
}