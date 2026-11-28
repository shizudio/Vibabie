import { design } from '../../data/landing';
import { details } from '../../data/form';
import { T } from '../../i18n/t';
import { Still } from '../Still';
import s from './Landing.module.css';

// The full machine, then three material crops: amber glass, champagne copper, matte warm grey.
const MATERIALS = ['cmf-glass', 'cmf-copper', 'cmf-matte'].map((id) => details.find((d) => d.still === id)!);

export function LDesign() {
  return (
    <section id="design" data-screen-label="Design" className={s.section}>
      <div className={s.wrap}>
        <div className={`${s.head} ${s.center}`}>
          <h2 className={s.hSection}><T v={design.title} /></h2>
        </div>
        <figure className={s.figure}>
          <div className={`${s.media} ${s.r169}`} data-reveal="0" data-reveal-kind="media">
            <Still name={design.hero.still} alt={design.hero.alt} sizes="(max-width: 1240px) 100vw, 1200px" className={s.cover} />
          </div>
          <figcaption className={s.body}><T v={design.hero.cap} /></figcaption>
        </figure>
        <div className={s.materials}>
          {MATERIALS.map((m, i) => (
            <figure key={m.still} className={s.figure}>
              <div className={`${s.media} ${s.r43}`} data-reveal={String(i)} data-reveal-kind="media">
                <Still name={m.still} alt={m.alt} sizes="(max-width: 760px) 100vw, 400px" className={s.cover} />
              </div>
              <figcaption>
                <span className={s.figName}><T v={m.name} /></span>
                <p className={s.body} style={{ marginTop: 4 }}><T v={m.cap} /></p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
