import { CutsProject } from "../types";

export function updateTextClipCore(
  project: CutsProject,
  clipId: string,
  content: string,
  style: {
    fontFamily?: string;
    fontSize: number;
    fontWeight: "normal" | "bold";
    color: string;
    align: "left" | "center" | "right";
    backgroundColor?: string;
    shadow?: boolean;
  }
): CutsProject {

  return {
    ...project,

    tracks: project.tracks.map(track => ({
      ...track,

      clips: track.clips.map(clip => {

        if (
          clip.id === clipId &&
          clip.type === "text"
        ) {
          return {
            ...clip,

            content,

            style: {
              ...clip.style,
              ...style,
            },
          };
        }

        return clip;
      }),
    })),
  };
}