import { l, T, type L } from '../i18n/t';
import { explodedView, finalSketch, futuristic, otherForms } from '../data/process';
import type { ProcessImage } from '../data/types';
import { FadeImage } from './FadeImage';
import { SectionHead } from './SectionHead';
import styles from './Process.module.css';

function Block({ n, title, children }: { n: string; title: L; children: React.ReactNode }) {
  return (
    <div className={styles.block}>
      <div data-reveal="0" className={styles.rule}>
        <span className={styles.n}>{n}</span>
        <b><T v={title} /></b>
      </div>
      {children}
    </div>
  );
}

function Row({ images }: { images: ProcessImage[] }) {
  return (
    <div data-reveal="1" className={styles.row}>
      {images.map((im) => (
        <figure key={im.src} className={styles.fig} style={{ flex: `${im.grow} 1 ${im.basis}px` }}>
          <FadeImage src={im.src} alt={im.alt} width={im.w} height={im.h} unoptimized loading="lazy" className={styles.img} />
        </figure>
      ))}
    </div>
  );
}

function Wide({ im }: { im: { src: string; alt: L; w: number; h: number } }) {
  return (
    <figure data-reveal="1" className={styles.final}>
      <FadeImage src={im.src} alt={im.alt} width={im.w} height={im.h} unoptimized loading="lazy" className={`${styles.img} ${styles.imgFinal}`} />
    </figure>
  );
}

export function Process() {
  return (
    <section id="process" data-screen-label="Design Process" aria-labelledby="s-proc" className={styles.section}>
      <SectionHead reveal id="s-proc" eyebrow={<T v={l('Design process', '设计过程')} />} title={<T v={l('From form exploration to the final shape.', '从形态探索到最终造型。')} />} />
      <Block n="01" title={l('Other form directions', '其他形态方向')}><Row images={otherForms} /></Block>
      <Block n="02" title={l('Futuristic inspiration', '未来感灵感')}><Row images={futuristic} /></Block>
      <Block n="03" title={l('Final form sketch', '最终形态草图')}><Wide im={finalSketch} /></Block>
      <Block n="04" title={l('Exploded view', '爆炸图')}><Wide im={explodedView} /></Block>
    </section>
  );
}
