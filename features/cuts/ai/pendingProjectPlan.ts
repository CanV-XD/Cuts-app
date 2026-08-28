// features/cuts/ai/pendingProjectPlan.ts
import { RecordingTimelineItem } from "./recordingContent";

export type PendingProjectPlan = {
  timeline: RecordingTimelineItem[];
  script: string;
  language: string;
  template: string;
  propertyInfo: string;
};

let pending: PendingProjectPlan | null = null;

export function setPendingProjectPlan(plan: PendingProjectPlan) {
  pending = plan;
}

export function consumePendingProjectPlan(): PendingProjectPlan | null {
  const value = pending;
  pending = null;
  return value;
}

export function peekPendingProjectPlan(): PendingProjectPlan | null {
  return pending;
}