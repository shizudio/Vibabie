import { useEffect } from 'react';

/**
 * Lightweight reveal for ordinary content. Mark an element `data-reveal="n"` (n = position inside its
 * own group; delay is n × --stagger) and optionally `data-reveal-kind="fade"` for copy that should only
 * change opacity. Timing comes from the motion tokens (globals.css [data-rv]). Elements already in the
 * first 90% of the viewport are left alone. Honours prefers-reduced-motion, including changes mid-session.
 */
export function RevealRoot() {
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    let io: IntersectionObserver | null = null;
    // Text is never hidden waiting for an animation: only media (data-reveal-kind="media") fades in.
    const els = () => Array.from(document.querySelectorAll<HTMLElement>('[data-reveal][data-reveal-kind="media"]'));

    const stop = () => {
      io?.disconnect();
      io = null;
      els().forEach((el) => el.removeAttribute('data-rv'));
    };
    const start = () => {
      io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (!e.isIntersecting) return;
            (e.target as HTMLElement).dataset.rv = 'in';
            io?.unobserve(e.target);
          }),
        { threshold: 0.15 },
      );
      els().forEach((el) => {
        if (el.getBoundingClientRect().top < innerHeight * 0.9) return;
        el.style.setProperty('--rv-delay', `calc(${Number(el.dataset.reveal || 0)} * var(--stagger))`);
        el.dataset.rv = 'pending';
        io!.observe(el);
      });
    };

    const onChange = () => (mq.matches ? stop() : start());
    if (!mq.matches) start();
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      io?.disconnect();
    };
  }, []);
  return null;
}
