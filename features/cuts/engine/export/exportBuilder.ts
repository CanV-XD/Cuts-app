// engine/export/exportBuilder.ts

import {
  CutsProject,
  CutsVideoClip,
  CutsAudioClip,
  CutsTextClip,
} from "../types";

import { getTimelineDuration } from "../utils/projectDuration";
import {
  RenderTimeline,
  RenderVideo,
  RenderAudio,
  RenderText,
} from "./types";
import { convertTextPosition } from "./convertTextPosition";

export type ExportResolution = {
  width: number;
  height: number;
  mode?: "fit" | "fill"; // default "fit"
};

// Default fallback when no resolution is provided
const DEFAULT_WIDTH = 1080;
const DEFAULT_HEIGHT = 1920;

function getExportSize(project: CutsProject): { width: number; height: number } {
  if (project.resolution?.width && project.resolution?.height) {
    return {
      width: project.resolution.width,
      height: project.resolution.height,
    };
  }

  // Safe fallback
  return {
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
  };
}

export function buildRenderTimeline(
  project: CutsProject,
  previewSize?: { width: number; height: number },
  exportResolution?: ExportResolution,
): RenderTimeline {
  // Priority:
  // 1. Explicit choice from the resolution modal
  // 2. Project resolution
  // 3. Safe default (portrait)
  const { width: videoWidth, height: videoHeight } =
    exportResolution ?? getExportSize(project);

  const fitMode = exportResolution?.mode ?? "fit";

  console.log("PROJECT RESOLUTION AT EXPORT", {
    resolution: project.resolution,
    chosenExport: exportResolution,
    final: { videoWidth, videoHeight, fitMode },
  });

  if (!previewSize) {
    throw new Error("Missing preview size for text position conversion");
  }

  const previewWidth = previewSize.width;
  const previewHeight = previewSize.height;

  const videos: RenderVideo[] = [];
  const audios: RenderAudio[] = [];
  const texts: RenderText[] = [];

  console.log("EXPORT SIZE DEBUG", {
    videoWidth,
    videoHeight,
    previewWidth,
    previewHeight,
    fitMode,
  });

  for (const track of project.tracks) {
    for (const clip of track.clips) {
      if (clip.hidden) continue;

      if (clip.type === "video") {
        const videoClip = clip as CutsVideoClip;
        const asset = project.assets.find((a) => a.id === videoClip.assetId);
        if (!asset?.uri) continue;

        videos.push({
          uri: asset.uri,
          timelineStart: videoClip.timelineStart,
          timelineEnd: videoClip.timelineEnd,
          sourceStart: videoClip.start,
          sourceEnd: videoClip.end,
          volume: videoClip.volume ?? 1,
        });
      }

      if (clip.type === "audio") {
        const audioClip = clip as CutsAudioClip;
        const asset = project.assets.find((a) => a.id === audioClip.assetId);
        if (!asset?.uri) continue;

        audios.push({
          uri: asset.uri,
          timelineStart: audioClip.timelineStart,
          timelineEnd: audioClip.timelineEnd,
          sourceStart: audioClip.start,
          sourceEnd: audioClip.end,
          volume: audioClip.volume ?? 1,
        });
      }

      if (clip.type === "text") {
        const textClip = clip as CutsTextClip;

        const { x, y, scale } = convertTextPosition(
          textClip.position.x,
          textClip.position.y,
          previewWidth,
          previewHeight,
          videoWidth,
          videoHeight,
        );

        const exportFontSize = Math.round(textClip.style.fontSize * scale);

        texts.push({
          content: textClip.content,
          pngUri: undefined,
          timelineStart: textClip.timelineStart,
          timelineEnd: textClip.timelineEnd,
          x,
          y,
          fontSize: exportFontSize,
          fontColor: textClip.style.color,
          fontFamily: textClip.style.fontFamily,
          fontWeight: textClip.style.fontWeight,
          backgroundColor: textClip.style.backgroundColor,
          align:
            textClip.style.align === "center" || textClip.style.align === "right"
              ? textClip.style.align
              : "left",
          shadow: textClip.style.shadow ?? false,
          scale,
        });
      }
    }
  }

  videos.sort((a, b) => a.timelineStart - b.timelineStart);
  audios.sort((a, b) => a.timelineStart - b.timelineStart);
  texts.sort((a, b) => a.timelineStart - b.timelineStart);

  return {
    duration: getTimelineDuration(project),
    videoWidth,
    videoHeight,
    fitMode, // ← needed by ffmpegCommandBuilder
    videos,
    audios,
    texts,
  };
}