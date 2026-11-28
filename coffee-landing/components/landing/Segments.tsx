import { useRef } from 'react';
import { useT } from '../../i18n/lang';
import { T, type L } from '../../i18n/t';
import s from './Landing.module.css';

/** Accessible single-choice selector (radio group): click, or arrow keys to move. */
export function Segments({ label, options, value, onChange }: { label: L; options: L[]; value: number; onChange: (i: number) => void }) {
  const t = useT();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => {
    const n = (i + options.length) % options.length;
    onChange(n);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={t(label)} className={s.segments} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o, i) => (
        <button
          key={o.en}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={value === i}
          tabIndex={value === i ? 0 : -1}
          onClick={() => onChange(i)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(i + 1); }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(i - 1); }
          }}
          className={`${s.segment} ${value === i ? s.segmentOn : ''}`}
        >
          <T v={o} />
        </button>
      ))}
    </div>
  );
}
