// features/cuts/ai/pendingRecordingTask.ts

export type PendingRecordingTask = {
  timelineItemId?: string;
  title: string;
  shot: string;
  fileName?: string;

  teleprompter?: string;
  suggestedDurationSec?: number;

  time?: string;
};

let pendingRecordingTask: PendingRecordingTask | null = null;

export function setPendingRecordingTask(
  task: PendingRecordingTask
) {
  pendingRecordingTask = task;
}

export function consumePendingRecordingTask() {
  const task = pendingRecordingTask;
  pendingRecordingTask = null;
  return task;
}

export function getPendingRecordingTask() {
  return pendingRecordingTask;
}