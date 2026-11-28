import { useEffect, useRef, useState } from 'react';

/**
 * Eases a displayed number toward `target`. Retargeting mid-flight continues from the current value;
 * the frame loop is cancelled on retarget and unmount, so nothing keeps playing after leaving a scene.
 * `delayMs` waits (on the same clock) before starting. duration 0 snaps.
 */
export function useTween(target: number, durationMs: number, delayMs = 0, enabled = true) {
  const [value, setValue] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    if (!enabled || durationMs <= 0) {
      cur.current = target;
      setValue(target);
      return;
    }
    const from = cur.current;
    if (from === target) return;
    let raf = 0;
    const t0 = performance.now() + delayMs;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / durationMs));
      const e = 1 - Math.pow(1 - t, 3);
      cur.current = from + (target - from) * e;
      setValue(cur.current);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, delayMs, enabled]);
  return value;
}
