export const MIN_DURATION = 0.3;
export const SNAP_THRESHOLD = 0.12;
export const EDGE_RESISTANCE = 0.35;

/**
 * Magnetic snap system
 */
export function magneticSnap(value: number, points: number[]) {
  "worklet";

  for (const p of points) {
    if (Math.abs(value - p) < SNAP_THRESHOLD) {
      return p;
    }
  }

  return value;
}

/**
 * Elastic resistance near boundaries
 */
export function applyElasticResistance(
  value: number,
  min: number,
  max: number
) {
  "worklet";

  if (value < min) {
    const delta = value - min;
    return min + delta * EDGE_RESISTANCE;
  }

  if (value > max) {
    const delta = value - max;
    return max + delta * EDGE_RESISTANCE;
  }

  return value;
}