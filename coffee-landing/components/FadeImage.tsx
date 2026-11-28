import type { CSSProperties, ImgHTMLAttributes, SyntheticEvent } from 'react';
import { useT } from '../i18n/lang';
import type { L } from '../i18n/t';
import styles from './FadeImage.module.css';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'alt' | 'src'> & {
  src: string;
  alt: string | L;
  fade?: boolean;
  /** Fill the positioned parent, as next/image `fill` did. */
  fill?: boolean;
  /** Accepted for parity with next/image; plain <img> has no equivalent. */
  unoptimized?: boolean;
  priority?: boolean;
};

// Stills ship as two files: `name.jpg` (2400 w) and `name-900.jpg` (900 w). Everything else is a single file.
const STILLS = '/work/coffee/assets/stills/';
function srcSetFor(src: string) {
  if (!src.startsWith(STILLS) || !src.endsWith('.jpg')) return undefined;
  return `${src.replace(/\.jpg$/, '-900.jpg')} 900w, ${src} 2400w`;
}

const FILL: CSSProperties = { position: 'absolute', height: '100%', width: '100%', inset: 0, color: 'transparent' };

/**
 * Plain <img> standing in for next/image: same `fill` and stills srcset (900 w / 2400 w), fades in once loaded
 * instead of popping in, with a bilingual alt. `fade={false}` for callers that control opacity themselves.
 */
export function FadeImage({ className, onLoad, onError, alt, fade = true, fill, unoptimized: _u, priority, style, src, sizes, loading, ...props }: Props) {
  const t = useT();
  const common = {
    ...props,
    src,
    srcSet: srcSetFor(src),
    sizes,
    alt: t(alt),
    loading: priority ? 'eager' as const : loading,
    decoding: 'async' as const,
    style: fill ? { ...FILL, ...style } : style,
  };
  if (!fade) return <img {...common} className={className} onLoad={onLoad} onError={onError} />;
  return (
    <img
      {...common}
      ref={(img) => {
        if (img && !img.complete) img.dataset.pending = '1';
      }}
      onLoad={(e: SyntheticEvent<HTMLImageElement>) => {
        delete e.currentTarget.dataset.pending;
        onLoad?.(e);
      }}
      onError={(e: SyntheticEvent<HTMLImageElement>) => {
        delete e.currentTarget.dataset.pending;
        onError?.(e);
      }}
      className={`${styles.fade} ${className ?? ''}`}
    />
  );
}
