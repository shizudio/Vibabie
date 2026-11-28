import { useEffect, useRef } from 'react';
import { brewing } from '../../data/landing';
import { useMedia, usePrefersReducedMotion } from '../../hooks/useMedia';
import { useScrollStage } from '../../hooks/useScrollStage';
import { scenes } from '../../lib/motion';
import { T } from '../../i18n/t';
import { Crossfade } from './Crossfade';
import s from './Landing.module.css';

const B = scenes.brewing;

/**
 * You / the machine / you. Pinned and scroll-driven on phones and desktops: each step is one discrete stage.
 * A very short viewport, or reduced motion, keeps the steps as buttons. The buttons also jump to a stage while pinned.
 */
export function LBrewing() {
  const reduced = usePrefersReducedMotion();
  const fits = useMedia(B.pinQuery, true);
  const pinned = fits && !reduced;
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useScrollStage(ref, brewing.steps.length, { enabled: pinned, hysteresis: B.hysteresis });
  useEffect(() => {
    if (!pinned) setActive(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);

  const go = (i: number) => {
    if (!pinned) return setActive(i);
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const range = el.offsetHeight - innerHeight;
    scrollTo({ top: top + (range * (i + 0.5)) / brewing.steps.length, behavior: 'smooth' });
  };

  return (
    <section
      id="brewing"
      ref={ref}
      data-screen-label="Brewing"
      className={`${s.section} ${pinned ? s.pinnedSection : ''}`}
      style={pinned ? { height: `calc(100vh + ${brewing.steps.length * B.stageVh}vh)` } : undefined}
    >
      <div className={pinned ? s.pinnedStage : undefined}>
        <div className={s.wrap}>
          <div className={s.head}>
            <h2 className={s.hSection}><T v={brewing.line} /></h2>
          </div>
          <div className={s.feature}>
            <Crossfade items={brewing.steps} active={active} ratio={s.r43} sizes="(max-width: 860px) 100vw, 700px" />
            <ol className={s.steps}>
              {brewing.steps.map((st, i) => (
                <li key={st.still}>
                  <button type="button" aria-pressed={active === i} onClick={() => go(i)} className={`${s.step} ${active === i ? s.stepOn : ''}`}>
                    <span className={`${s.who} ${st.machine ? s.whoMachine : ''}`}><T v={st.who} /></span>
                    <span className={s.stepTitle}><T v={st.title} /></span>
                    <span className={s.stepBody}><T v={st.body} /></span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
