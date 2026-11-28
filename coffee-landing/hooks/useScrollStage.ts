import { useRef, useState, type RefObject } from 'react';
import { clamp } from '../lib/math';
import { stageFromProgress } from '../lib/stages';
import { useRafScroll } from './useRafScroll';

/**
 * Discrete stage for a tall pinned section. Progress is measured every frame, but React state only
 * changes when the stage changes, so small scroll movements never re-render the scene.
 */
export function useScrollStage(
  ref: RefObject<HTMLElement | null>,
  count: number,
  opts: { enabled?: boolean; hysteresis?: number } = {},
) {
  const { enabled = true, hysteresis = 0.12 } = opts;
  const [stage, setStage] = useState(0);
  const prev = useRef(0);
  useRafScroll(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const span = r.height - innerHeight;
    const p = span <= 0 ? 1 : clamp(-r.top / span);
    const next = stageFromProgress(p, count, prev.current, hysteresis);
    if (next !== prev.current) {
      prev.current = next;
      setStage(next);
    }
  });
  return [stage, (s: number) => { prev.current = s; setStage(s); }] as const;
}
