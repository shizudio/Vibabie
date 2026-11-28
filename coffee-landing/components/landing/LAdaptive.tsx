import { useState } from 'react';
import { adaptive } from '../../data/landing';
import { l, T } from '../../i18n/t';
import { Crossfade } from './Crossfade';
import { Segments } from './Segments';
import s from './Landing.module.css';

/** One condition at a time. The line under the control is the adjustment. */
export function LAdaptive() {
  const [i, setI] = useState(0);
  const c = adaptive.conditions[i];
  return (
    <section id="adaptive" data-screen-label="Adaptive" className={`${s.section} ${s.band}`}>
      <div className={s.wrap}>
        <div className={s.head}>
          <h2 className={s.hSection}><T v={adaptive.line} /></h2>
        </div>
        <div className={`${s.feature} ${s.featureFlip}`}>
          <Crossfade items={adaptive.conditions.map((x) => ({ still: x.id, alt: x.alt }))} active={i} ratio={s.r45} sizes="(max-width: 860px) 100vw, 480px" />
          <div>
            <Segments label={l('Choose a condition', '选择环境条件')} options={adaptive.conditions.map((x) => x.name)} value={i} onChange={setI} />
            <p className={s.body} style={{ marginTop: 22 }} aria-live="polite"><T v={c.line} /></p>
          </div>
        </div>
      </div>
    </section>
  );
}
