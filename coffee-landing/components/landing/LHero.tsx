import { hero } from '../../data/landing';
import { T } from '../../i18n/t';
import { ExpandableVideo } from '../ExpandableVideo';
import { FILM_EVENT, FilmButton } from './FilmButton';
import s from './Landing.module.css';

const POSTER = '/work/coffee/assets/stills/hero-poster.jpg';

/** Headline first, then the film sized to the rest of the first screen. */
export function LHero() {
  return (
    <header id="top" data-screen-label="Hero" className={s.hero}>
      <div className={`${s.wrap} ${s.head} ${s.center}`}>
        <h2 className={s.hHero}>
          <span><T v={hero.line1} /></span>
          <span><T v={hero.line2} /></span>
        </h2>
        <p className={s.intro}><T v={hero.intro} /></p>
        <div className={s.actions}>
          <a href="#brewing" className={`${s.btn} ${s.secondary}`}><T v={hero.explore} /></a>
          <FilmButton label={hero.watch} />
        </div>
      </div>
      <div id="film" className={s.heroMedia}>
        <div className={s.heroFrame}>
          <ExpandableVideo
            src="/work/coffee/assets/video/full.mp4"
            poster={POSTER}
            label={hero.film}
            radius={24}
            expandOnPlay
            expandAt="bottom"
            showExpand
            preload="auto"
            inlineControls={false}
            playEvent={FILM_EVENT}
          />
        </div>
      </div>
    </header>
  );
}
