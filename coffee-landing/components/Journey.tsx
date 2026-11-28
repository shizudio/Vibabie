import { useEffect, useRef, useState } from 'react';
import { useMedia, useMobile, usePrefersReducedMotion } from '../hooks/useMedia';
import { useT } from '../i18n/lang';
import { l, T } from '../i18n/t';
import { FrameStore } from '../lib/frameStore';
import { scenes } from '../lib/motion';
import { captionStage } from '../lib/stages';
import { seg } from '../lib/math';
import { FRAME_COUNT, journeyRanges } from '../data/journey';
import { Still } from './Still';
import styles from './Journey.module.css';

const FULL_DIR = '/work/coffee/assets/seq/journey/';
const MOBILE_DIR = '/work/coffee/assets/seq/journey/900/';
const EYEBROW = l("The cup's journey", '杯子的旅程');
const frameUrl = (dir: string, i1: number) => `${dir}${String(i1).padStart(4, '0')}.webp`;
const J = scenes.journey;

/** The cup's journey. Scroll scrubs the frame sequence on phones and desktops. Static stages only when motion is reduced or the viewport is too short to pin. */
export function Journey() {
  const tx = useT();
  const reduced = usePrefersReducedMotion();
  const tall = useMedia(J.pinQuery, true);
  const pinned = !reduced && tall;
  return (
    <section id="journey" data-screen-label="Journey" aria-label={tx(l('The journey of a cup', '一杯咖啡的旅程'))} className={styles.section} style={pinned ? { height: `calc(100vh + ${J.scrollVh}vh)` } : undefined}>
      {pinned ? <Pinned /> : <StaticStages />}
    </section>
  );
}

function Captions({ stage }: { stage: number }) {
  return (
    <div className={styles.cap}>
      {/* All captions share one grid cell, so the box never changes size; no live region (no chatter while scrolling). */}
      <h2 className={styles.h2}>
        {journeyRanges.map(([, , text], i) => (
          <span key={text.en} className={styles.capText} data-on={i === stage} aria-hidden={i !== stage}>
            <T v={text} />
          </span>
        ))}
      </h2>
      <div aria-hidden="true" className={styles.ticks}>
        {journeyRanges.map((r, i) => (
          <span key={r[0]} data-on={i <= stage} />
        ))}
      </div>
    </div>
  );
}

function Pinned() {
  const tx = useT();
  const mobile = useMobile();
  const [dataset, setDataset] = useState<'900' | 'full'>(mobile ? '900' : 'full');
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState(0);
  const [glow, setGlow] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // The viewport class decides the starting dataset (the 900 px frames on phones).
  useEffect(() => {
    setDataset(mobile ? '900' : 'full');
    setFailed(false);
  }, [mobile]);

  useEffect(() => {
    const el = root.current?.closest('section');
    const c = canvas.current;
    if (!el || !c) return;
    const dir = dataset === '900' ? MOBILE_DIR : FULL_DIR;
    let target = 0; // 0-based frame index for the current scroll position
    let raf = 0;
    let shown = { id: -1, w: 0, h: 0 };
    let dead = false;
    let stageNow = 0;

    const store = new FrameStore<HTMLImageElement>({
      count: FRAME_COUNT,
      concurrency: J.frames.concurrency,
      maxDecoded: J.frames.keep,
      load: (i, signal) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const im = new Image();
          im.decoding = 'async';
          signal.addEventListener('abort', () => {
            im.src = '';
            reject(new Error('aborted'));
          });
          im.src = frameUrl(dir, i + 1);
          // decode() resolves once the frame is decoded, so drawing it later never stalls the scroll
          im.decode().then(() => resolve(im), reject);
        }),
      onLoad: (i) => {
        setReady(true);
        if (shown.id !== target) requestDraw();
      },
      onUnavailable: () => {
        if (dead) return;
        if (dataset === '900') setDataset('full'); // missing mobile set → full-size frames
        else setFailed(true); // → stable still fallback
      },
    });

    /** Cover-fit the nearest decoded frame; at most one draw per animation frame, skipped when nothing changed. */
    const draw = () => {
      raf = 0;
      const id = store.nearest(target);
      const bmp = id === null ? undefined : store.frames.get(id);
      if (id === null || !bmp) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(c.clientWidth * dpr);
      const h = Math.round(c.clientHeight * dpr);
      if (shown.id === id && shown.w === w && shown.h === h) return;
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const s = Math.max(w / bmp.naturalWidth, h / bmp.naturalHeight);
      const dw = bmp.naturalWidth * s;
      const dh = bmp.naturalHeight * s;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(bmp, (w - dw) / 2, (h - dh) / 2, dw, dh);
      shown = { id, w, h };
    };
    const requestDraw = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    let scrollRaf = 0;
    const measure = () => {
      scrollRaf = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - innerHeight;
      const p = span <= 0 ? 1 : Math.min(1, Math.max(0, -r.top / span));
      const f = Math.round(p * (FRAME_COUNT - 1));
      if (f !== target) {
        target = f;
        store.setTarget(f);
        requestDraw();
      }
      const next = captionStage(f + 1, journeyRanges, stageNow, J.hysteresisFrames);
      if (next !== stageNow) {
        stageNow = next;
        setStage(next);
      }
      setGlow((g) => {
        const v = Math.round(seg(p, 0.85, 1) * 100) / 100;
        return v === g ? g : v;
      });
    };
    const onScroll = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(measure);
    };
    const onResize = () => {
      onScroll();
      requestDraw();
    };

    // Only load when the scene is near the viewport; stop and abort when it is not.
    const io = new IntersectionObserver((es) => store.setActive(es.some((e) => e.isIntersecting)), {
      rootMargin: `${J.frames.prefetchViewports * 100}% 0px`,
    });
    io.observe(el);
    measure();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    return () => {
      dead = true;
      io.disconnect();
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(scrollRaf);
      store.dispose();
      setReady(false);
    };
  }, [dataset]);

  return (
    <div ref={root} className={styles.stage}>
      <span className={styles.eyebrow}><T v={EYEBROW} /></span>
      <div className={styles.wrap}>
        <div aria-hidden="true" className={styles.glow} style={{ opacity: glow }} />
        <div role="img" aria-label={tx(l(`The cup's journey inside the machine: ${journeyRanges[stage][2].en}`, `杯子在机身内的旅程：${journeyRanges[stage][2].zh}`))} className={styles.frame}>
          {failed && <Still name="moving" alt="" sizes="(max-width: 734px) 100vw, 1100px" className={styles.fallback} />}
          <canvas ref={canvas} aria-hidden="true" className={styles.canvas} style={{ opacity: ready && !failed ? 1 : 0 }} />
        </div>
      </div>
      <Captions stage={stage} />
    </div>
  );
}

/** Reduced motion or a short viewport: five selected stages in normal flow, loading only those frames. */
function StaticStages() {
  const tx = useT();
  return (
    <div className={styles.static}>
      <span className={styles.eyebrow}><T v={EYEBROW} /></span>
      <ol className={styles.stages}>
        {J.staticFrames.map((f, i) => (
          <li key={f} className={styles.stageItem}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={frameUrl(FULL_DIR, f)}
              srcSet={`${frameUrl(MOBILE_DIR, f)} 900w, ${frameUrl(FULL_DIR, f)} 1600w`}
              sizes="(max-width: 734px) 100vw, 360px"
              width={1600}
              height={900}
              loading="lazy"
              decoding="async"
              alt={tx(l(`The cup's journey: ${journeyRanges[i][2].en}`, `杯子的旅程：${journeyRanges[i][2].zh}`))}
              className={styles.stageImg}
            />
            <span className={styles.stageNo}>{String(i + 1).padStart(2, '0')}</span>
            <b><T v={journeyRanges[i][2]} /></b>
          </li>
        ))}
      </ol>
    </div>
  );
}
