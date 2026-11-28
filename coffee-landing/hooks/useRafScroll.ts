import { useEffect, useRef } from 'react';

/** Runs `cb` once on mount and then at most once per animation frame while scrolling or resizing. */
export function useRafScroll(cb: () => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      ref.current();
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    ref.current();
    return () => {
      removeEventListener('scroll', on);
      removeEventListener('resize', on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
}
