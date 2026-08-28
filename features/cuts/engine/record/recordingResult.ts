// features/cuts/engine/record/recordingResult.ts

export type PendingRecordedMedia = {
  uri: string;
  duration: number;
  width?: number;
  height?: number;
  type: "video" | "audio";

  /**
   * If this recording came from a guided-plan shot,
   * this identifies the timeline item that it belongs to.
   */
  timelineItemId?: string;

  /**
   * The filename chosen for this recording.
   *
   * Example:
   * My_Project_shot-1.mp4
   */
  fileName?: string;
};

let pendingRecordedMedia: PendingRecordedMedia | null = null;

export function setPendingRecordedMedia(
  media: PendingRecordedMedia
) {
  pendingRecordedMedia = media;
}

export function consumePendingRecordedMedia() {
  const media = pendingRecordedMedia;
  pendingRecordedMedia = null;
  return media;
}

// --------------------------------------------------
// Checkers
// --------------------------------------------------

export function hasPendingRecordedMedia() {
  return pendingRecordedMedia !== null;
}

export function hasPendingRecordedVideo() {
  return pendingRecordedMedia?.type === "video";
}

export function hasPendingRecordedAudio() {
  return pendingRecordedMedia?.type === "audio";
}

// --------------------------------------------------
// Optional getter without consuming
// --------------------------------------------------

export function getPendingRecordedMedia() {
  return pendingRecordedMedia;
}

// --------------------------------------------------
// Backward compatible helpers
// --------------------------------------------------

export function setPendingRecordedVideo(
  video: Omit<PendingRecordedMedia, "type">
) {
  setPendingRecordedMedia({
    ...video,
    type: "video",
  });
}

export function setPendingRecordedAudio(
  audio: Omit<PendingRecordedMedia, "type">
) {
  setPendingRecordedMedia({
    ...audio,
    type: "audio",
  });
}

export const consumePendingRecordedVideo =
  consumePendingRecordedMedia;