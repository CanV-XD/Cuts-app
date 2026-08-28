import { RenderTimeline } from "./types";
import { buildFFmpegCommand } from "./ffmpegCommandBuilder";

import { FFmpegKit } from "@wokcito/ffmpeg-kit-react-native";
import * as FileSystem from "expo-file-system/legacy";

export async function exportWithFFmpeg(
  timeline: RenderTimeline,
  onProgress?: (progress: number) => void,
) {
  const command = buildFFmpegCommand(timeline);

  console.log("FFmpeg command:");
  console.log(command);

  // TODO: change default export file name
  const outputPath = `${FileSystem.cacheDirectory}cuts_export_${Date.now()}.mp4`;

  const finalCommand = command.replace("output.mp4", outputPath);
  console.log("ACTUAL EXPORT FILE:", outputPath);
  console.log('FINAL EXPORT SIZE', timeline.videoWidth, timeline.videoHeight);

  console.log("Executing FFmpeg:");
  console.log(finalCommand);

  const session = await new Promise<any>((resolve) => {
    FFmpegKit.executeAsync(
      finalCommand,
      async (completedSession) => {
        resolve(completedSession);
      },
      undefined, // log callback (optional)
      (statistics: any) => {
        try {
          if (!statistics) return;

          // Support both method-style and plain-object style
          const currentTime =
            typeof statistics.getTime === "function"
              ? Number(statistics.getTime())
              : Number(statistics.time ?? 0);

          const durationMs = (timeline.duration ?? 0) * 1000;

          if (durationMs > 0 && !Number.isNaN(currentTime) && currentTime >= 0) {
            const progress = Math.min(currentTime / durationMs, 1);
            onProgress?.(progress);
          }
        } catch (e) {
          // Never let the statistics callback throw
          console.warn("Statistics callback error:", e);
        }
      },
    );
  });

  const returnCode = await session.getReturnCode();

  if (returnCode.isValueSuccess()) {
    console.log("Export success:", outputPath);
    // tmp debug
    const inspectCommand =`-hide_banner -i "${outputPath}" -f null -`;

    console.log("INSPECT EXPORTED FILE:", inspectCommand);

    await FFmpegKit.executeAsync(
      inspectCommand,
      async () => {},
      (log) => {
        console.log("EXPORTED FILE INSPECTION:", log.getMessage());
      }
    );
    return {
      success: true,
      path: outputPath,
    };
  }

  const failStack = await session.getFailStackTrace();

  console.log("FFmpeg failed:", failStack);

  return {
    success: false,
    message: "FFmpeg execution failed",
  };
}