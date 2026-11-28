import type { L } from '../../i18n/t';
import { Still } from '../Still';
import s from './Landing.module.css';

type Item = { still: string; alt: L };

/**
 * Stacked stills. The active image is shown outright — a crossfade of two product scenes reads as a smear,
 * and the selected step would not match the picture while it ran.
 */
export function Crossfade({ items, active, sizes, ratio }: { items: Item[]; active: number; sizes: string; ratio: string }) {
  return (
    <div className={`${s.media} ${ratio}`}>
      {items.map((it, i) => (
        <Still
          key={it.still}
          name={it.still}
          alt={it.alt}
          sizes={sizes}
          fade={false}
          hidden={i !== active}
          className={s.fadeLayer}
          style={{ opacity: i === active ? 1 : 0 }}
        />
      ))}
    </div>
  );
}
