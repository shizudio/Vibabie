import { useEffect, useRef } from 'react';
import { useMedia, usePrefersReducedMotion } from '../hooks/useMedia';
import { useScrollStage } from '../hooks/useScrollStage';
import { scenes } from '../lib/motion';
import { useT } from '../i18n/lang';
import { l, T } from '../i18n/t';
import { ctxMedia, uxSteps } from '../data/ux';
import { Still } from './Still';
import styles from './UxStills.module.css';

/**
 * The five-step flow. Pinned and scroll-driven when there is room (wide, tall, motion welcome): each step is one
 * discrete stage, so tiny scroll movements never flip the image. Otherwise it rests in normal flow and the
 * step buttons drive it. The buttons work in both modes.
 */
export function UxStills() {
  const t = useT();
  const reduced = usePrefersReducedMotion();
  const wide = useMedia(scenes.ux.pinQuery, true);
  const pinned = wide && !reduced;
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useScrollStage(trackRef, uxSteps.length, { enabled: pinned, hysteresis: scenes.ux.hysteresis });
  useEffect(() => {
    if (!pinned) setActive(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);
  const go = (i: number) => {
    if (!pinned) return setActive(i);
    const el = trackRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const range = el.offsetHeight - innerHeight;
    scrollTo({ top: top + (range * (i + 0.5)) / uxSteps.length, behavior: 'smooth' });
  };
  return (
    <section data-screen-label="Context media" aria-labelledby="s-ctx" className={styles.section}>
      <h2 id="s-ctx" className={styles.srOnly}><T v={l('Using it, with environmental sensing', '环境感知下的使用体验')} /></h2>
      <div ref={trackRef} className={styles.track} style={pinned ? { height: `calc(100vh + ${uxSteps.length * scenes.ux.stageVh}vh)` } : undefined}>
      <div className={`${styles.stage} ${pinned ? styles.pinned : ''}`}>
        <figure className={styles.frame}>
          {uxSteps.map((st, i) => (
            <Still
              key={st.id}
              name={st.id}
              alt={l(`${st.title.en}: ${st.body.en}`, `${st.title.zh}：${st.body.zh}`)}
              sizes="(max-width: 734px) 100vw, 1100px"
              className={styles.still}
              fade={false}
              hidden={i !== active}
              style={{ opacity: i === active ? 1 : 0 }}
            />
          ))}
          <figcaption className={styles.caption}>
            <span />
            <span className={styles.badge}>0{active + 1} / 05</span>
          </figcaption>
        </figure>
        <ol aria-label={t(l('Usage flow', '使用流程'))} className={styles.steps}>
          {uxSteps.map((st, i) => (
            <li key={st.id}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === active ? 'step' : undefined}
                className={`${styles.step} ${i === active ? styles.stepOn : ''}`}
              >
                <span className={styles.who}><T v={st.who} /></span>
                <b className={styles.stepTitle}><T v={st.title} /></b>
                <span className={styles.stepBody}><T v={st.body} /></span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      </div>
      <div className={styles.cards}>
        {ctxMedia.map((cm) => (
          <figure key={cm.id} data-reveal="1" className={styles.card}>
            <div className={styles.cardMedia}>
              <Still name={cm.id} alt={cm.alt} sizes="(max-width: 734px) 100vw, 380px" className={styles.cover} />
              <div className={styles.overlay}>
                <span className={styles.sense}><T v={cm.sense} /></span>
                <span className={styles.act}><T v={cm.act} /></span>
              </div>
            </div>
            <figcaption className={styles.cap}>
              <b><T v={cm.title} /></b>
              <span><T v={cm.line} /></span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
