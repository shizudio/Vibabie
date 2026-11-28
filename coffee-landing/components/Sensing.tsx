import { useEffect, useRef, useState } from 'react';
import { useMedia, usePrefersReducedMotion } from '../hooks/useMedia';
import { useScrollStage } from '../hooks/useScrollStage';
import { useT } from '../i18n/lang';
import { l, T } from '../i18n/t';
import { useTween } from '../hooks/useTween';
import { motion, scenes } from '../lib/motion';
import { changedOutputs } from '../lib/stages';
import { senseCards, senseLinks, senseParams, senseStageCount } from '../data/sensing';
import { SectionHead } from './SectionHead';
import styles from './Sensing.module.css';

const TL = scenes.sensing.timeline;
const TOTAL_MS = TL.signalOutAtMs + TL.signalOutMs;

type Run = { key: number; changed: number[]; animate: boolean };

function Param({ index, applied, animate, flashKey }: { index: number; applied: boolean; animate: boolean; flashKey?: number }) {
  const p = senseParams[index];
  // The tween lives here and survives re-renders; only the value span is re-keyed to restart its flash.
  const shown = useTween(applied ? p.to : p.from, TL.outputMs, TL.outputAtMs, animate);
  const text = p.digits ? shown.toFixed(p.digits) : String(Math.round(shown));
  return (
    <>
      <span className={styles.pLabel}><T v={p.label} /></span>
      <span key={flashKey ?? 'rest'} className={`${styles.pValue} ${flashKey ? styles.pFlash : ''}`}>{text} <T v={p.unit} /></span>
    </>
  );
}

/**
 * The proof scene. A scroll position maps to one of five discrete stages; each stage change plays one
 * short cause-and-effect run (input → amber signal → hub → output). The visuals at rest are a pure
 * function of the stage, so reversing, jumping, entering midway and resizing are always coherent.
 */
export function Sensing() {
  const tx = useT();
  const ref = useRef<HTMLElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const signal = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();
  const wide = useMedia(scenes.sensing.pinQuery, true);
  const pinned = wide && !reduced;

  const [stage, setStage] = useScrollStage(ref, senseStageCount, { enabled: pinned, hysteresis: scenes.sensing.hysteresis });
  const [run, setRun] = useState<Run | null>(null);
  const prev = useRef(stage);
  const mounted = useRef(false);
  // Anything that happens in the first moments (loading, or landing mid-scene) just rests; it does not play a run.
  const [live, setLive] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLive(true), 400);
    return () => clearTimeout(t);
  }, []);

  // Unpinned (short, narrow or reduced motion): rest on the settled result; the stage buttons drive it.
  useEffect(() => {
    if (!pinned) {
      setStage(senseStageCount - 1);
      prev.current = senseStageCount - 1;
      setRun(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);

  // Stage changed after the first paint → one run. The first stage (on load / mid-page entry) just rests.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      prev.current = stage;
      return;
    }
    if (prev.current === stage) return;
    if (!live) {
      prev.current = stage;
      return;
    }
    const changed = changedOutputs(prev.current, stage, senseLinks.length).map((k) => senseLinks[k].param);
    prev.current = stage;
    setRun((r) => ({ key: (r?.key ?? 0) + 1, changed, animate: !reduced }));
  }, [stage, reduced, live]);

  // The amber signal and the hub's acknowledgement (WAAPI: cancelled with the element, no stale timers).
  useEffect(() => {
    if (!run?.animate) return;
    const s = signal.current;
    const h = hub.current;
    const anims: Animation[] = [];
    if (s) {
      const o1 = TL.signalInMs / TOTAL_MS;
      const o2 = TL.signalOutAtMs / TOTAL_MS;
      anims.push(
        s.animate(
          [
            { left: '0%', opacity: 0, offset: 0 },
            { left: '0%', opacity: 1, offset: 0.06 },
            { left: 'calc(50% - 54px)', opacity: 1, offset: o1 },
            { left: 'calc(50% - 54px)', opacity: 1, offset: o2 },
            { left: 'calc(100% - 10px)', opacity: 1, offset: 0.94 },
            { left: 'calc(100% - 10px)', opacity: 0, offset: 1 },
          ],
          { duration: TOTAL_MS, easing: motion.ease.out, fill: 'none' },
        ),
      );
    }
    if (h) {
      anims.push(
        h.animate(
          [{ boxShadow: '0 0 0 0 rgba(226,163,92,0.45)' }, { boxShadow: '0 0 0 12px rgba(226,163,92,0)' }],
          { delay: TL.ackAtMs, duration: TL.ackMs + 120, easing: motion.ease.out, fill: 'none' },
        ),
      );
    }
    return () => anims.forEach((a) => a.cancel());
  }, [run]);

  const latest = stage > 0 ? senseLinks[stage - 1].input : -1; // the input behind the last applied stage
  const appliedParams = new Set(senseLinks.slice(0, stage).map((k) => k.param));
  const label =
    stage === 0
      ? l('Baseline', '基准状态')
      : l(`Input ${stage}/${senseLinks.length} · ${senseCards[latest].label.en}`, `输入 ${stage}/${senseLinks.length} · ${senseCards[latest].label.zh}`);

  const goStage = (i: number) => {
    if (!pinned) return setStage(i);
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const range = el.offsetHeight - innerHeight;
    scrollTo({ top: top + (range * (i + 0.5)) / senseStageCount, behavior: 'smooth' });
  };

  const height = pinned ? `calc(100vh + ${(senseStageCount - 1) * scenes.sensing.stageVh}vh)` : undefined;

  return (
    <section id="proof" ref={ref} data-screen-label="Proof" className={styles.section} style={{ height }}>
      <div className={`${styles.stage} ${pinned ? styles.pinned : ''}`}>
        <SectionHead
          gap={10}
          size="md"
          eyebrow={<T v={l('4.1 · Sensing the beans and the environment', '4.1 · 咖啡豆与环境状态感知')} />}
          title={<T v={l('From indirect signals, inferring the state of the ingredients.', '从间接信号，推测原料状态。')} />}
        />
        <div className={styles.grid}>
          <div className={styles.cards}>
            {senseCards.map((card, i) => {
              const isLatest = i === latest;
              const pulse = !!run?.animate && isLatest;
              return (
                <div
                  key={pulse ? `${i}-${run!.key}` : i}
                  className={`${styles.card} ${isLatest ? styles.cardOn : ''} ${i === 4 ? styles.cardAux : ''} ${pulse ? styles.cardPulse : ''}`}
                >
                  <span className={styles.label}><T v={card.label} /></span>
                  <span className={styles.value}><T v={card.value} /></span>
                </div>
              );
            })}
          </div>
          <div aria-hidden="true" className={styles.lane}>
            <div className={styles.line} />
            <div ref={hub} className={styles.hub}>
              <T v={l('State', '状态')} />
              <br />
              <T v={l('estimate', '估计')} />
            </div>
            <div className={styles.line} />
            <span ref={signal} className={styles.signal} />
          </div>
          <div className={styles.params}>
            {senseParams.map((p, i) => {
              const hit = !!run?.animate && run.changed.includes(i);
              return (
                <div key={i} className={styles.param}>
                  <Param index={i} applied={appliedParams.has(i)} animate={live && !reduced} flashKey={hit ? run!.key : undefined} />
                </div>
              );
            })}
            <span className={styles.example}><T v={l('All values above are examples.', '以上均为示例数值')} /></span>
          </div>
        </div>
        <div className={styles.stepper}>
          <span className={styles.stepLabel}><T v={label} /></span>
          <div role="group" aria-label={tx(l('Choose stage', '选择阶段'))} className={styles.pills}>
            {Array.from({ length: senseStageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goStage(i)}
                aria-pressed={i === stage}
                aria-label={i === 0 ? tx(l('Baseline', '基准状态')) : tx(l(`Input ${i}`, `输入 ${i}`))}
                className={`${styles.pill} ${i === stage ? styles.pillOn : ''}`}
              >
                {i === 0 ? <T v={l('Base', '基准')} /> : i}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
