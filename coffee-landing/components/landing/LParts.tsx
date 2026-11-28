import { explodedView } from '../../data/process';
import { inside } from '../../data/landing';
import { T } from '../../i18n/t';
import { FadeImage } from '../FadeImage';
import s from './Landing.module.css';

/** The one process image that stays on the landing, with a way into the rest. */
export function LParts() {
  return (
    <section id="parts" data-screen-label="Exploded" className={s.section}>
      <div className={s.wrap}>
        <div className={`${s.head} ${s.center}`}>
          <h2 className={s.hSection}><T v={inside.parts} /></h2>
        </div>
        <FadeImage
          src={explodedView.src}
          alt={explodedView.alt}
          width={explodedView.w}
          height={explodedView.h}
          unoptimized
          className={s.partsImg}
        />
        <p className={s.more}><a href="#inside"><T v={inside.title} /></a></p>
      </div>
    </section>
  );
}
