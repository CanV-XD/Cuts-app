// features/cuts/ai/recordingContent.ts

export type RecordingTimelineItem = {
  id: string;
  shot: string;                    // description of what to film
  script?: string;                 // teleprompter / lines for THIS shot only
  suggestedDurationSec?: number;   // e.g. 5  (replaces cumulative "0–5s")
  shotNumber?: number;             // fixed, not affected by re-order
  time?: string;                   // keep for backward-compat / display fallback
  line?: string;                   // old field, keep if still used elsewhere
  isManual?: boolean;
};

type RecordingContent = {
  teleprompterScript: string | null;
  recordScript: string | null;
  timeline: RecordingTimelineItem[];

};

const projectRecordingContent: Record<
  string,
  RecordingContent
> = {};

/**
 * Save / replace the recording content for one project.
 *
 * If teleprompter is omitted, preserve the existing
 * teleprompter script for this project.
 */
export function setRecordingContent(
  projectId: string,
  teleprompter: string | undefined,
  record: string,
  timeline: RecordingTimelineItem[],
) {
  const existing = projectRecordingContent[projectId];

  projectRecordingContent[projectId] = {
    teleprompterScript:
      teleprompter !== undefined
        ? teleprompter
        : existing?.teleprompterScript ?? "",
    recordScript: record,
    timeline,
  };
}

/**
 * Get the recording content for one project.
 */
export function getRecordingContent(
  projectId: string
): RecordingContent {
  return (
    projectRecordingContent[projectId] ?? {
      teleprompterScript: null,
      recordScript: null,
      timeline: [],
    }
  );
}

/**
 * Get only the teleprompter script.
 */
export function getTeleprompterScript(
  projectId: string
): string | null {
  return (
    projectRecordingContent[projectId]
      ?.teleprompterScript ?? null
  );
}

/**
 * Get only the record script.
 */
export function getRecordScript(
  projectId: string
): string | null {
  return (
    projectRecordingContent[projectId]
      ?.recordScript ?? null
  );
}

/**
 * Get only the recording timeline.
 */
export function getRecordingTimeline(
  projectId: string
): RecordingTimelineItem[] {
  return (
    projectRecordingContent[projectId]
      ?.timeline ?? []
  );
}

/**
 * Clear recording content for one project.
 *
 * Call this when the user leaves the entire
 * Cuts project, NOT when leaving RecordScreen.
 */
export function clearRecordingContent(
  projectId: string
) {
  delete projectRecordingContent[projectId];
}