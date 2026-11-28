import { useState } from 'react';
import { methods } from '../../data/landing';
import { l, T } from '../../i18n/t';
import { Crossfade } from './Crossfade';
import { Segments } from './Segments';
import s from './Landing.module.css';

/** Espresso brews on the machine; pour-over and French press only get their grounds from it. */
export function LMethods() {
  const [i, setI] = useState(0);
  const m = methods.modes[i];
  return (
    <section id="methods" data-screen-label="Methods" className={`${s.section} ${s.methods}`}>
      <div className={s.wrap}>
        <div className={`${s.head} ${s.center}`}>
          <h2 className={s.hSection}><T v={methods.line} /></h2>
          <Segments label={l('Choose a brewing method', '选择冲煮方式')} options={methods.modes.map((x) => x.name)} value={i} onChange={setI} />
        </div>
        <div className={s.methodVisual}>
          <Crossfade items={methods.modes} active={i} ratio={s.r169} sizes="(max-width: 1240px) 100vw, 900px" />
        </div>
        <p className={`${s.body} ${s.methodLine}`} aria-live="polite">
          <span className={s.methodName}><T v={m.name} /></span>
          <T v={m.line} />
        </p>
      </div>
    </section>
  );
}
