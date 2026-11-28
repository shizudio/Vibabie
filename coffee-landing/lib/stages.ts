// Pure state logic for scroll-driven scenes (no DOM), so it can be unit-tested.

/**
 * Maps scroll progress (0–1) to one of `count` discrete stages. `prev` adds hysteresis: the stage only
 * changes once progress has moved `hysteresis` (a fraction of one stage) past the boundary, so tiny
 * reversals near a boundary do not flip the state back and forth.
 */
export function stageFromProgress(p: number, count: number, prev?: number, hysteresis = 0.12): number {
  const raw = Math.min(count - 1, Math.max(0, Math.floor(p * count)));
  if (prev === undefined || prev === raw) return raw;
  const lo = prev / count - (hysteresis / count);
  const hi = (prev + 1) / count + (hysteresis / count);
  return p >= lo && p < hi ? prev : raw;
}

export type FrameRange = readonly [from: number, to: number, label: unknown];

/** Caption stage for a 1-based frame number, with a ±`hyst` frame dead-band around the previous stage. */
export function captionStage(frame: number, ranges: readonly FrameRange[], prev?: number, hyst = 2): number {
  const find = (f: number) => {
    const i = ranges.findIndex(([a, b]) => f >= a && f <= b);
    return i < 0 ? (f < ranges[0][0] ? 0 : ranges.length - 1) : i;
  };
  const raw = find(frame);
  if (prev === undefined || prev === raw) return raw;
  const [a, b] = ranges[prev];
  return frame >= a - hyst && frame <= b + hyst ? prev : raw;
}

/** Which parameter indexes changed between two sensing stages (stage s has applied params 0..s-1). */
export function changedOutputs(prev: number, next: number, paramCount: number): number[] {
  const lo = Math.max(0, Math.min(prev, next));
  const hi = Math.min(paramCount, Math.max(prev, next));
  return Array.from({ length: Math.max(0, hi - lo) }, (_, i) => lo + i);
}
