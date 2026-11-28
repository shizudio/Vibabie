import { useEffect, useRef, useState } from 'react';
import { useMedia, usePrefersReducedMotion } from '../hooks/useMedia';
import { useT } from '../i18n/lang';
import { l, T } from '../i18n/t';
import { useRafScroll } from '../hooks/useRafScroll';
import { useScrollStage } from '../hooks/useScrollStage';
import { clamp, seg } from '../lib/math';
import { scenes } from '../lib/motion';
import { principles, tasteSteps, waveBase } from '../data/feedback';
import { preferences } from '../data/landing';
import styles from './Feedback.module.css';

/**
 * Feedback and preference learning, four stages. Pinned and scroll-driven on phones and desktops (one discrete
 * stage per step, so small scroll movements never flip it). A very short viewport, or reduced motion, rests on
 * the last stage and the tabs select it. The tabs also jump to a stage while pinned.
 */
export function Feedback() {
  const tx = useT();
  const reduced = usePrefersReducedMotion();
  const fits = useMedia(scenes.feedback.pinQuery, true);
  const pinned = fits && !reduced;
  const ref = useRef<HTMLElement>(null);
  const [stage, setStage] = useScrollStage(ref, tasteSteps.length, { enabled: pinned, hysteresis: scenes.feedback.hysteresis });
  useEffect(() => {
    if (!pinned) setStage(tasteSteps.length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);
  // Continuous, scroll-linked detail inside the stages (the brew timer and the voice waveform), as in the
  // original. Written straight to the DOM per frame; React only re-renders when the whole-second value changes.
  const F = scenes.feedback;
  const [sec, setSec] = useState<number>(F.brewSeconds);
  const bar = useRef<HTMLDivElement>(null);
  const wave = useRef<HTMLDivElement>(null);
  useRafScroll(() => {
    const el = ref.current;
    if (!el) return;
    let p = 1;
    if (pinned) {
      const r = el.getBoundingClientRect();
      const span = r.height - innerHeight;
      p = span <= 0 ? 1 : clamp(-r.top / span);
    }
    const brew = seg(p, 0, F.brewUntil);
    if (bar.current) bar.current.style.width = `${(brew * 100).toFixed(1)}%`;
    const s = Math.round(brew * F.brewSeconds);
    setSec((prev) => (prev === s ? prev : s));
    wave.current?.querySelectorAll('span').forEach((b, i) => {
      b.style.height = `${Math.round(waveBase[i] * (0.6 + 0.4 * Math.abs(Math.sin(p * 30 + i))))}px`;
    });
  });

  const choose = (i: number) => {
    if (!pinned) return setStage(i);
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const range = el.offsetHeight - innerHeight;
    scrollTo({ top: top + (range * (i + 0.5)) / tasteSteps.length, behavior: 'smooth' });
  };
  return (
    <section
      id="preferences"
      ref={ref}
      data-screen-label="Feedback"
      data-nav-tone="dark"
      aria-label={tx(l('Feedback and preference learning', '反馈与偏好学习'))}
      className={styles.section}
      style={pinned ? { height: `calc(100vh + ${tasteSteps.length * scenes.feedback.stageVh}vh)` } : undefined}
    >
      <div className={`${styles.stage} ${pinned ? styles.pinned : ''}`}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 className={styles.h2}><T v={preferences.line} /></h2>
        </div>
        <div role="tablist" aria-label={tx(l('Feedback flow', '反馈流程'))} className={styles.chips}>
          {tasteSteps.map((step, i) => (
            <button
              key={step.en}
              type="button"
              role="tab"
              id={`fb-tab-${i}`}
              aria-selected={stage === i}
              aria-controls="fb-panel"
              tabIndex={stage === i ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') choose((stage + 1) % tasteSteps.length);
                if (e.key === 'ArrowLeft') choose((stage + tasteSteps.length - 1) % tasteSteps.length);
              }}
              className={`${styles.chip} ${stage === i ? styles.chipOn : ''}`}
            >
              <T v={step} />
            </button>
          ))}
        </div>
        <div id="fb-panel" role="tabpanel" aria-labelledby={`fb-tab-${stage}`} className={styles.strip}>
          <div aria-hidden="true" className={styles.glow} style={{ background: `radial-gradient(ellipse, rgba(226,163,92,${F.glow[stage]}), rgba(226,163,92,0) 70%)` }} />
          {stage === 0 && (
            <div key="s0" className={styles.row}>
              <span className={styles.big}><T v={l('Extracting', '正在萃取')} /></span>
              <div className={styles.bar}><div ref={bar} className={styles.barFill} /></div>
              <span className={styles.sec}>{sec} s</span>
            </div>
          )}
          {stage === 1 && (
            <div key="s1" className={`${styles.row} ${styles.between}`}>
              <span className={styles.big}><T v={l('How was this cup?', '这一杯怎么样？')} /></span>
              <div className={styles.btns}>
                <span className={styles.btnOn}><T v={l('Too sour', '太酸')} /></span>
                <span className={styles.btn}><T v={l('Just right', '刚好')} /></span>
                <span className={styles.btn}><T v={l('Too bitter', '太苦')} /></span>
              </div>
            </div>
          )}
          {stage === 2 && (
            <div key="s2" className={`${styles.row} ${styles.voice}`}>
              <div className={styles.mic} />
              <div ref={wave} aria-hidden="true" className={styles.wave}>
                {waveBase.map((h, i) => (
                  <span key={i} style={{ height: h }} />
                ))}
              </div>
              <span className={styles.big}><T v={l('“A little sour, short aftertaste.”', '“有点酸，后味短。”')} /></span>
            </div>
          )}
          {stage === 3 && (
            <div key="s3" className={`${styles.row} ${styles.between}`}>
              <div className={styles.suggest}>
                <span className={styles.why}><T v={l('Suggestion for the next cup · Reason: feedback was sour', '下一杯建议 · 原因：反馈偏酸')} /></span>
                <span className={styles.big}><T v={l('Grind 1 step finer', '研磨调细 1 档')} /></span>
              </div>
              <div className={`${styles.btns} ${styles.wrap}`}>
                <span className={styles.btnOn}><T v={l('Accept', '接受')} /></span>
                <span className={styles.btn}><T v={l('Keep my recipe', '保留我的配方')} /></span>
              </div>
            </div>
          )}
        </div>
        <span className={styles.example}><T v={l('Interface and values are examples', '界面与数值均为示例')} /></span>
        <ul className={styles.principles}>
          {principles.map((p) => (
            <li key={p.en}><T v={p} /></li>
          ))}
        </ul>
      </div>
      </div>
    </section>
  );
}
