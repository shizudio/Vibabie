import { T, type L } from '../../i18n/t';
import s from './Landing.module.css';

export const FILM_EVENT = 'shizudio:film';

/** Plays (and expands) the hero film from anywhere on the page. */
export function FilmButton({ label, variant = 'primary' }: { label: L; variant?: 'primary' | 'secondary' }) {
  return (
    <button type="button" className={`${s.btn} ${variant === 'primary' ? s.primary : s.secondary}`} onClick={() => dispatchEvent(new Event(FILM_EVENT))}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.8v10.4L12 7z" fill="currentColor" /></svg>
      <T v={label} />
    </button>
  );
}
