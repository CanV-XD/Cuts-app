export const PX_PER_SECOND = 30;

export function timeToPixels(time: number): number {
  return time * PX_PER_SECOND;
}

export function durationToWidth(start: number, end: number): number {
  return (end - start) * PX_PER_SECOND;
}