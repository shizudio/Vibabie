import { useT } from '../i18n/lang';
import { l, T } from '../i18n/t';
import { loopSteps } from '../data/loop';
import { SectionHead } from './SectionHead';
import styles from './Loop.module.css';

export function Loop() {
  const t = useT();
  return (
    <section id="functions" data-screen-label="04 Loop" data-nav-tone="dark" aria-labelledby="s04" className={styles.section}>
      <div className={styles.inner}>
        <SectionHead
          reveal
          tone="dark"
          id="s04"
          eyebrow={<T v={l('04 · Core functions', '04 · 核心功能')} />}
          title={<T v={l('Intelligence is a continuous loop.', '智能化，是一个持续的闭环。')} />}
          body={
            <T
              v={l(
                'The system does not rely on a single sensor for a verdict. It estimates state from several indirect signals, adjusts during brewing, and improves step by step from user feedback.',
                '系统不依赖单一传感器得出结论，而是综合多种间接信号估计状态，在冲煮中调整，并依据用户反馈逐步优化。',
              )}
            />
          }
        />
        <ol data-reveal="3" aria-label={t(l('Intelligent loop', '智能闭环'))} className={styles.steps}>
          {loopSteps.map((s) => (
            <li key={s.n} className={s.kind === 'machine' ? styles.machine : styles.human}>
              <span className={styles.who}>{s.n} · <T v={s.who} /></span>
              <b><T v={s.title} /></b>
              <span className={styles.body}><T v={s.body} /></span>
            </li>
          ))}
        </ol>
        <p data-reveal="4" className={styles.note}>
          <T v={l('The result of 05 goes back to 01 and becomes the reference for the next sensing.', '05 优化后的结果回到 01，成为下一次感知的参照。')} />
        </p>
      </div>
    </section>
  );
}
