import { useEffect, useRef, useState } from 'react';
import { useMedia, usePrefersReducedMotion } from '../hooks/useMedia';
import { useScrollStage } from '../hooks/useScrollStage';
import { useT } from '../i18n/lang';
import { l, T } from '../i18n/t';
import { scenes } from '../lib/motion';
import { headSteps, headVisual } from '../data/sharedHead';
import { ExpandableVideo } from './ExpandableVideo';
import styles from './SharedHead.module.css';

/**
 * One outlet, powder and water in turn. Pinned and scroll-driven when there is room: each valve position is one
 * discrete stage (the valve rotation itself is a short transition, so tiny scrolls never twitch it). Otherwise it
 * rests in normal flow and the step buttons drive it. The buttons work in both modes.
 */
export function SharedHead() {
  const tx = useT();
  const reduced = usePrefersReducedMotion();
  const wide = useMedia(scenes.sharedHead.pinQuery, true);
  const pinned = wide && !reduced;
  const ref = useRef<HTMLElement>(null);
  const [stage] = useScrollStage(ref, headSteps.length, { enabled: pinned, hysteresis: scenes.sharedHead.hysteresis });
  const [pick, setPick] = useState(0);
  useEffect(() => {
    if (!pinned) setPick(0);
  }, [pinned]);
  const i = pinned ? stage : pick;
  const choose = (k: number) => {
    if (!pinned) return setPick(k);
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const range = el.offsetHeight - innerHeight;
    scrollTo({ top: top + (range * (k + 0.5)) / headSteps.length, behavior: 'smooth' });
  };
  const v = headVisual(i);
  const cur = headSteps[i];

  return (
    <>
    <section
      ref={ref}
      data-screen-label="Shared head"
      aria-labelledby="s-head"
      className={styles.section}
      style={pinned ? { height: `calc(100vh + ${headSteps.length * scenes.sharedHead.stageVh}vh)` } : undefined}
    >
      <div className={`${styles.stage} ${pinned ? styles.pinned : ''}`}>
        <div className={styles.head}>
          <span className={styles.eyebrow}><T v={l('Internal structure · Shared outlet head', '内部结构 · 共用出口头')} /></span>
          <h2 id="s-head" className={styles.h2}><T v={l('One outlet, releasing powder and water in turn.', '一个出口，分时释放粉与水。')} /></h2>
          <p className={styles.p}>
            <T
              v={l(
                'The powder path and the water path are physically separate inside the body and only meet at the outlet head. A rotating switching valve decides which path is open, so grinding and extraction share one station and the user never has to move the portafilter.',
                '粉道与水路在机身内物理隔离，仅在出口头处汇合。旋转切换阀决定当前开放哪一路，使研磨与萃取共用同一工位，用户无需移动手柄。',
              )}
            />
          </p>
        </div>
        <div className={styles.grid}>
          <div role="img" aria-label={tx(l(`Shared outlet head cross-section: ${cur.title.en}`, `共用出口头剖面示意：${cur.title.zh}`))} className={styles.diagram}>
            <div className={`${styles.box} ${styles.grinder}`} style={{ background: v.grinderBg }}>
              <b><T v={l('Burr grinding chamber', '锥刀研磨仓')} /></b><span><T v={l('Beans → powder', '咖啡豆 → 粉')} /></span>
            </div>
            <div className={`${styles.box} ${styles.boiler}`} style={{ background: v.boilerBg }}>
              <b><T v={l('Temperature-controlled boiler', '温控锅炉')} /></b><span><T v={l('Water → hot water', '水 → 热水')} /></span>
            </div>
            <div className={styles.pipe} style={{ left: '22%', top: '22%', width: '4%', height: '30%' }}><i style={{ background: v.chuteColor, opacity: v.chuteO }} /></div>
            <div className={styles.pipe} style={{ left: '22%', top: '49%', width: '20%', height: '4%' }}><i style={{ background: v.chuteColor, opacity: v.chuteO }} /></div>
            <div className={styles.pipe} style={{ right: '22%', top: '22%', width: '4%', height: '30%' }}><i style={{ background: '#E2A35C', opacity: v.waterO }} /></div>
            <div className={styles.pipe} style={{ right: '22%', top: '49%', width: '20%', height: '4%' }}><i style={{ background: '#E2A35C', opacity: v.waterO }} /></div>
            <span className={styles.tag} style={{ left: '28%', top: '34%' }}><T v={l('Powder path', '粉道')} /></span>
            <span className={styles.tag} style={{ right: '28%', top: '34%' }}><T v={l('Water path', '水路')} /></span>
            <div className={styles.head2} style={{ boxShadow: `0 0 0 ${v.headGlow}px rgba(226,163,92,0.25)` }}>
              <div className={styles.valve} style={{ transform: `rotate(${cur.deg}deg)` }}><span /></div>
            </div>
            <span className={styles.tag} style={{ left: '50%', top: '66%', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}><T v={l('Shared outlet head · rotating switching valve', '共用出口头 · 旋转切换阀')} /></span>
            <div className={styles.out} style={{ opacity: v.outO }}>
              <span style={{ background: v.outColor }} /><span style={{ background: v.outColor }} /><span style={{ background: v.outColor }} />
            </div>
            <div className={styles.handle}>
              <div className={styles.bed} style={{ height: v.bedH }} />
              <span style={{ color: v.bedLabel }}><T v={l('Portafilter / grounds container', '冲煮手柄 / 接粉容器')} /></span>
            </div>
          </div>
          <div className={styles.steps}>
            {headSteps.map((hs, k) => (
              <button key={hs.title.en} type="button" onClick={() => choose(k)} aria-current={k === i} className={`${styles.step} ${k === i ? styles.stepOn : ''}`}>
                <span className={styles.n}>{String(k + 1).padStart(2, '0')} · <T v={l('Valve', '阀位')} /> {hs.deg}°</span>
                <b><T v={hs.title} /></b>
                <span className={styles.body}><T v={hs.body} /></span>
              </button>
            ))}
            <p className={styles.note}>
              <T
                v={l(
                  'The structure is a schematic. Dimensions and valve angles are design assumptions.',
                  '结构为原理示意，尺寸与阀位角度为设计假设。',
                )}
              />
            </p>
          </div>
        </div>
      </div>
    </section>
    <div className={styles.selector}>
      <figure data-reveal="0" data-reveal-kind="fade" className={styles.figure}>
        <ExpandableVideo preload="near" src="/work/coffee/assets/video/selector.mp4" label={l('How the rotating dual-outlet selector works: one outlet that switches between dropping powder and extraction', '旋转式双出口选择器工作原理：同一个出口，在落粉与萃取之间切换')} radius={28} />
        <figcaption>
          <b><T v={l('Rotating dual-outlet selector.', '旋转式双出口选择器。')} /></b>
          <span>
            <T
              v={l(
                'One outlet, switched by rotation: ground coffee falls into the portafilter or grounds container, or extracted espresso flows into the cup.',
                '同一个出口，通过旋转切换：研磨后的咖啡粉落入手柄或接粉容器，或萃取的浓缩咖啡流入杯中。',
              )}
            />
          </span>
        </figcaption>
      </figure>
    </div>
    </>
  );
}
