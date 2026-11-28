import { useState } from 'react';
import { useRafScroll } from './useRafScroll';

/**
 * True while the landing fills the top of the viewport. On shizudio.me the landing sits below the project intro,
 * so its fixed bar and language toggle appear only once you have scrolled into it, and leave again past its end.
 */
export function useInLanding(bar = 52) {
  const [inside, setInside] = useState(false);
  useRafScroll(() => {
    const root = document.querySelector('.coffee-site');
    if (!root) return setInside(false);
    const r = root.getBoundingClientRect();
    setInside(r.top <= 0 && r.bottom > bar);
  });
  return inside;
}
