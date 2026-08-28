import { CutsProject } from "../types";

import { buildRenderTimeline, ExportResolution } from "./exportBuilder";
import { exportWithFFmpeg } from "./ffmpegExporter";

type GenerateTextPNG = (
  text: {
    content: string;
    x: number;
    y: number;
    fontSize: number;
    fontFamily: string;
    fontWeight: string;
    fontColor: string;
    backgroundColor?: string;
    align?: "left" | "center" | "right";
    shadow?: boolean;
    scale?: number;
  },
  size: { width: number; height: number }
) => Promise<string>;

export async function exportVideo(
  project: CutsProject,
  generateTextPNG: GenerateTextPNG,
  onProgress?: (progress: number) => void,
  previewSize?: { width: number; height: number },
  exportResolution?: ExportResolution,
) {
  console.log(
  "EXPORT VIDEO PREVIEW SIZE",
  previewSize
);
  const timeline = buildRenderTimeline(project, previewSize, exportResolution);

  for (const text of timeline.texts) {
    text.pngUri = await generateTextPNG(
      {
        content: text.content,
        x: text.x,
        y: text.y,
        fontSize: text.fontSize,
        fontFamily: text.fontFamily,
        fontWeight: (text.fontWeight ?? "normal") as any,
        fontColor: text.fontColor,
        backgroundColor: text.backgroundColor,
        align: text.align,
        shadow: text.shadow,
        scale: text.scale,
      },
      {
        width: timeline.videoWidth,
        height: timeline.videoHeight,
      }
    );
  }

  return exportWithFFmpeg(timeline, onProgress);
}