// recordScript.ts

const pendingRecordScripts: Record<string, string | null> = {};

export function setPendingRecordScript(
  projectId: string,
  script: string
) {
  pendingRecordScripts[projectId] = script;
}

export function consumePendingRecordScript(
  projectId: string
): string | null {
  const script = pendingRecordScripts[projectId] ?? null;
  delete pendingRecordScripts[projectId];
  return script;
}

export function peekPendingRecordScript(
  projectId: string
): string | null {
  return pendingRecordScripts[projectId] ?? null;
}

export function clearPendingRecordScript(
  projectId: string
) {
  delete pendingRecordScripts[projectId];
}