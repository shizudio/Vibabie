import type { L } from '../i18n/t';
import { FadeImage } from './FadeImage';

type Props = {
  name: string;
  alt: string | L;
  sizes: string;
  className?: string;
  style?: React.CSSProperties;
  /** Fade in on load (default). Turn off where the caller controls opacity itself. */
  fade?: boolean;
  /** Hide from the accessibility tree when another still in the stack is the visible one. */
  hidden?: boolean;
};

/** A still from /assets/stills, filling its (positioned) parent. Loader picks the -900 or full-size file. */
export function Still({ name, alt, sizes, className, style, fade = true, hidden = false }: Props) {
  return <FadeImage src={`/work/coffee/assets/stills/${name}.jpg`} alt={alt} fill sizes={sizes} loading="lazy" className={className} style={style} fade={fade} aria-hidden={hidden || undefined} />;
}
