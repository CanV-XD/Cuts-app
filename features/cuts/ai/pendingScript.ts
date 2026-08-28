// pendingScript.ts
const pendingScripts: Record<string, string | null> = {};

export function setPendingTeleprompterScript(
  projectId: string,
  script: string
) {
  pendingScripts[projectId] = script;
}

export function consumePendingTeleprompterScript(
  projectId: string
): string | null {
  const value = pendingScripts[projectId] ?? null;
  delete pendingScripts[projectId];
  return value;
}

export function peekPendingTeleprompterScript(
  projectId: string
): string | null {
  return pendingScripts[projectId] ?? null;
}

export function clearPendingTeleprompterScript(
  projectId: string
) {
  delete pendingScripts[projectId];
}