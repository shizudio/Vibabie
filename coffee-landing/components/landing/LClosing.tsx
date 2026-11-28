import { closing } from '../../data/landing';
import { T } from '../../i18n/t';
import { Footer } from '../Footer';
import { Still } from '../Still';
import s from './Landing.module.css';

export function LClosing() {
  return (
    <section id="closing" data-screen-label="Closing" className={s.section}>
      <div className={`${s.wrap} ${s.head} ${s.center}`} style={{ marginBottom: 0 }}>
        <h2 className={s.hSection}><T v={closing.title} /></h2>
      </div>
      <div className={`${s.media} ${s.r32} ${s.closingMedia}`} data-reveal="0" data-reveal-kind="media">
        <Still name="scene-04" alt={closing.alt} sizes="(max-width: 1140px) 100vw, 1100px" className={s.cover} />
      </div>
      <div className={s.footer}><Footer /></div>
    </section>
  );
}
