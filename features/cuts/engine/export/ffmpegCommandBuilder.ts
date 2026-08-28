import { RenderTimeline } from "./types";

function getScaleFilter(
  width: number,
  height: number,
  mode: "fit" | "fill" = "fit"
): string {
  if (mode === "fill") {
    return (
      `scale=${width}:${height}:force_original_aspect_ratio=increase,` +
      `crop=${width}:${height},` +
      `setsar=1,fps=30`
    );
  }

  // Fit (letterbox / pillarbox)
  return (
    `scale=${width}:${height}:force_original_aspect_ratio=decrease,` +
    `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,` +
    `setsar=1,fps=30`
  );
}

export function buildFFmpegCommand(timeline: RenderTimeline): string {
  const { videoWidth, videoHeight, fitMode = "fit", duration } = timeline;

  if (duration <= 0) {
    throw new Error("Project duration must be > 0");
  }

  console.log(
    "FINAL EXPORT SIZE",
    videoWidth,
    videoHeight,
    "mode:",
    fitMode,
    "duration:",
    duration
  );

  const inputs: string[] = [];
  const filterParts: string[] = [];
  const textInputs: string[] = [];

  // ------------------------------------------------------------------
  // 1. Video inputs
  // ------------------------------------------------------------------
  timeline.videos.forEach((video, index) => {
    const srcDuration = video.sourceEnd - video.sourceStart;
    if (srcDuration <= 0) return;

    inputs.push(
      "-ss",
      video.sourceStart.toString(),
      "-t",
      srcDuration.toString(),
      "-i",
      `"${video.uri}"`
    );
    const start = video.timelineStart;

    filterParts.push(
      `[${index}:v]${getScaleFilter(videoWidth, videoHeight, fitMode)},`+
      `setpts=PTS-STARTPTS+${start}/TB[v${index}]`
    );
  });

  // ------------------------------------------------------------------
  // 2. External / recorded audio inputs
  // ------------------------------------------------------------------
  const audioStartIndex = timeline.videos.length;

  timeline.audios.forEach((audio, index) => {
    const srcDuration = audio.sourceEnd - audio.sourceStart;
    if (srcDuration <= 0) return;

    const inputIndex = audioStartIndex + index;

    inputs.push(
      "-ss",
      audio.sourceStart.toString(),
      "-t",
      srcDuration.toString(),
      "-i",
      `"${audio.uri}"`
    );
  });

  // ------------------------------------------------------------------
  // 3. Text PNG inputs
  // ------------------------------------------------------------------
  const textStartIndex = timeline.videos.length + timeline.audios.length;

  timeline.texts.forEach((text) => {
    if (!text.pngUri) {
      console.log("Skipping text without PNG:", text.content);
      return;
    }

    textInputs.push(
      "-loop",
      "1",
      "-framerate",
      "30",
      "-t",
      duration.toString(),
      "-i",
      `"${text.pngUri}"`
    );
  });

  // ------------------------------------------------------------------
  // 4. Base black canvas + silent audio
  // ------------------------------------------------------------------
  filterParts.push(
    `color=c=black:s=${videoWidth}x${videoHeight}:r=30:d=${duration}[basev]`
  );

  filterParts.push(
    `anullsrc=r=48000:cl=stereo,atrim=duration=${duration},asetpts=N/SR/TB[basea]`
  );

  // ------------------------------------------------------------------
  // 5. Overlay videos onto black canvas
  // ------------------------------------------------------------------
  let currentVideoLabel = "basev";

  timeline.videos.forEach((video, index) => {
    const srcDuration = video.sourceEnd - video.sourceStart;
    if (srcDuration <= 0) return;

    const nextLabel = `voverlay${index}`;

    filterParts.push(
      `[${currentVideoLabel}][v${index}]overlay=` +
        `x=0:y=0:` +
        `format=auto:` +
        `eof_action=pass:` +
        `enable='between(t,${video.timelineStart},${video.timelineEnd})'` +
        `[${nextLabel}]`
    );

    currentVideoLabel = nextLabel;
  });

  // ------------------------------------------------------------------
  // 6. Overlay texts
  // ------------------------------------------------------------------
  let currentLabel = currentVideoLabel;
  let textCount = 0;

  timeline.texts.forEach((text, index) => {
    if (!text.pngUri) return;

    const inputIndex = textStartIndex + index;
    const nextLabel = `txt${textCount}`;

    filterParts.push(
      `[${currentLabel}][${inputIndex}:v]overlay=` +
        `x=0:y=0:` +
        `format=auto:` +
        `enable='between(t,${text.timelineStart},${text.timelineEnd})'` +
        `[${nextLabel}]`
    );

    currentLabel = nextLabel;
    textCount++;
  });

  const finalVideoLabel = currentLabel;

  // ------------------------------------------------------------------
  // 7. Audio mixing (respects volume on both videos & external audio)
  // ------------------------------------------------------------------
  const audioLabels: string[] = ["[basea]"];

  // Video clip audio (skip if volume === 0 → muted)
  timeline.videos.forEach((video, index) => {
    if ((video.volume ?? 1) === 0) return; // muted

    const startMs = Math.round(video.timelineStart * 1000);

    filterParts.push(
      `[${index}:a]aresample=48000,` +
        `volume=${video.volume ?? 1},` +
        `adelay=${startMs}|${startMs}[va${index}]`
    );

    audioLabels.push(`[va${index}]`);
  });

  // External / recorded audio
  timeline.audios.forEach((audio, index) => {
    if ((audio.volume ?? 1) === 0) return; // muted

    const inputIndex = audioStartIndex + index;
    const startMs = Math.round(audio.timelineStart * 1000);

    filterParts.push(
      `[${inputIndex}:a]aresample=48000,` +
        `volume=${audio.volume ?? 1},` +
        `adelay=${startMs}|${startMs}[exta${index}]`
    );

    audioLabels.push(`[exta${index}]`);
  });

  // Final mix
  if (audioLabels.length === 1) {
    filterParts.push(`[basea]anull[finala]`);
  } else {
    filterParts.push(
      `${audioLabels.join("")}amix=` +
        `inputs=${audioLabels.length}:` +
        `duration=first:` +
        `dropout_transition=0:` +
        `normalize=0[finala]`
    );
  }

  // ------------------------------------------------------------------
  // 8. Build command
  // ------------------------------------------------------------------
  const filter = filterParts.join(";");

  const command = [
    "-y",
    ...inputs,
    ...textInputs,
    "-filter_complex",
    `"${filter}"`,
    "-map",
    `[${finalVideoLabel}]`,
    "-map",
    "[finala]",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-crf",
    "20",
    "-preset",
    "medium",
    "-movflags",
    "+faststart",
    "output.mp4",
  ];

  return command.join(" ");
}