import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMedia';
import { useT } from '../i18n/lang';
import { l, T, type L } from '../i18n/t';
import { motion, scenes } from '../lib/motion';
import styles from './ExpandableVideo.module.css';

type Phase = 'closed' | 'opening' | 'open' | 'closing';
type Props = {
  src: string;
  label: L;
  radius: number;
  poster?: string;
  className?: string;
  /** Extra class for the expand button (the hero uses it for its entrance). */
  actionClassName?: string;
  /** Also expand when playback starts (the hero film). Closing never re-expands a video that keeps playing. */
  expandOnPlay?: boolean;
  /**
   * 'auto' buffers from page load (the hero film); 'near' fetches metadata first and switches to full buffering
   * once the player is within a viewport of the screen; 'metadata' only reads metadata.
   */
  preload?: 'auto' | 'near' | 'metadata';
  /** false: no native controls inline (they appear only once expanded). */
  inlineControls?: boolean;
  /** Show the expand pill even when inline controls are off. Defaults to inlineControls. */
  showExpand?: boolean;
  /** Keep the pill off the top edge, where the sticky nav covers it. */
  expandAt?: 'top' | 'bottom';
  /** Window event name that starts playback (lets buttons elsewhere on the page play this film). */
  playEvent?: string;
};

const RATIO = 16 / 9;

/** Largest 16:9 box that fits the viewport, centred. Uniform scale only: the video is never stretched. */
function fitBox() {
  const vw = document.documentElement.clientWidth;
  const vh = innerHeight;
  const w = Math.min(vw, vh * RATIO);
  const h = w / RATIO;
  return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
}

/**
 * Inline 16:9 player with an explicit expand action. Expanding keeps the *same* <video> element (so
 * playback never restarts) and animates its shell with transform + a uniform scale from the in-page
 * frame to a viewport-fitted box. The shell is `position: fixed`; if an ancestor happens to create a
 * containing block (transform, filter…), the offset is measured and cancelled out instead of assumed.
 * While open: role=dialog, focus is moved in and contained, the rest of the page is inert, Escape and
 * the backdrop close it, and focus returns to the expand button.
 */
export function ExpandableVideo({ src, label, radius, poster, className, actionClassName, expandOnPlay = false, preload = 'metadata', inlineControls = true, showExpand, expandAt = 'top', playEvent }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  const anim = useRef<Animation | null>(null);
  const fallback = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const undoInert = useRef<(() => void) | null>(null);
  const [phase, setPhaseState] = useState<Phase>('closed');
  const phaseRef = useRef<Phase>('closed');
  const tx = useT();
  const reduced = usePrefersReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };

  const lockScroll = (on: boolean) => {
    // `scrollbar-gutter: stable` (globals.css) keeps the layout width identical, so no jump.
    document.documentElement.style.overflow = on ? 'hidden' : '';
  };

  /** Make everything outside the player inert (siblings along the ancestor chain). */
  const isolate = () => {
    const changed: Element[] = [];
    let node: Element | null = shell.current;
    while (node && node !== document.documentElement) {
      const parent: Element | null = node.parentElement;
      if (!parent) break;
      for (const child of Array.from(parent.children)) {
        if (child === node || child.hasAttribute('inert') || child.hasAttribute('data-modal-backdrop')) continue;
        if (child.tagName === 'SCRIPT' || child.tagName === 'STYLE') continue;
        child.setAttribute('inert', '');
        changed.push(child);
      }
      node = parent;
    }
    undoInert.current = () => changed.forEach((c) => c.removeAttribute('inert'));
  };

  /** Lay the shell out at its final (open) size; returns the final box and the containing-block offset. */
  const layoutOpen = () => {
    const s = shell.current!;
    const f = fitBox();
    s.style.transform = 'none';
    Object.assign(s.style, {
      position: 'fixed', left: '0px', top: '0px', right: 'auto', bottom: 'auto',
      width: `${f.w}px`, height: `${f.h}px`, zIndex: '100', transformOrigin: '0 0',
    });
    const r = s.getBoundingClientRect();
    return { f, cx: r.left, cy: r.top };
  };

  const transformAt = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) scale(${scale})`;
  /** The page is dimmed by a huge shadow on the shell itself: same stacking context, so it can never end up over the video. */
  const dim = (a: number) => `0 0 0 300vmax rgba(0,0,0,${a})`;

  const finishOpen = useCallback(() => {
    if (phaseRef.current !== 'opening') return;
    clearTimeout(fallback.current);
    setPhase('open');
  }, []);

  const finishClose = useCallback(() => {
    if (phaseRef.current !== 'closing') return;
    clearTimeout(fallback.current);
    anim.current?.cancel();
    anim.current = null;
    shell.current?.removeAttribute('style');
    lockScroll(false);
    undoInert.current?.();
    undoInert.current = null;
    setPhase('closed');
  }, []);

  const expand = useCallback(() => {
    const s = shell.current;
    const fr = frame.current;
    if (!s || !fr || phaseRef.current !== 'closed') return;
    const o = fr.getBoundingClientRect();
    lockScroll(true);
    isolate();
    const { f, cx, cy } = layoutOpen();
    const scale = o.width / f.w;
    const from = transformAt(o.left - cx, o.top - cy, scale);
    const to = transformAt(f.x - cx, f.y - cy, 1);
    setPhase('opening');
    if (reducedRef.current) {
      s.style.transform = to;
      s.style.borderRadius = '0px';
      s.style.boxShadow = dim(1);
      finishOpen();
      return;
    }
    s.style.borderRadius = `${radius / scale}px`; // radius is scaled with the box: keep it visually constant
    const a = s.animate(
      [
        { transform: from, borderRadius: `${radius / scale}px`, boxShadow: dim(0) },
        { transform: to, borderRadius: '0px', boxShadow: dim(1) },
      ],
      { duration: scenes.video.openMs, easing: motion.ease.out, fill: 'both' },
    );
    anim.current = a;
    a.finished.then(finishOpen, () => {});
    fallback.current = setTimeout(finishOpen, scenes.video.openMs + scenes.video.fallbackSlackMs);
  }, [radius, finishOpen]);

  const close = useCallback(() => {
    const s = shell.current;
    const fr = frame.current;
    if (!s || !fr || (phaseRef.current !== 'open' && phaseRef.current !== 'opening')) return;
    clearTimeout(fallback.current);
    setPhase('closing');
    if (reducedRef.current) {
      finishClose();
      return;
    }
    const a = anim.current;
    if (a && a.playState !== 'idle') {
      // Same keyframes, played backwards from wherever they are (handles interrupting the opening).
      a.updatePlaybackRate(-(scenes.video.openMs / scenes.video.closeMs));
      a.play();
      a.addEventListener('finish', finishClose, { once: true });
    } else {
      // The layout changed (resize) while open: build a fresh closing animation from where it is now.
      const o = fr.getBoundingClientRect();
      const { f, cx, cy } = layoutOpen();
      const scale = o.width / f.w;
      const na = s.animate(
        [
          { transform: transformAt(f.x - cx, f.y - cy, 1), borderRadius: '0px', boxShadow: dim(1) },
          { transform: transformAt(o.left - cx, o.top - cy, scale), borderRadius: `${radius / scale}px`, boxShadow: dim(0) },
        ],
        { duration: scenes.video.closeMs, easing: motion.ease.out, fill: 'both' },
      );
      anim.current = na;
      na.addEventListener('finish', finishClose, { once: true });
    }
    fallback.current = setTimeout(finishClose, scenes.video.closeMs + scenes.video.fallbackSlackMs);
  }, [radius, finishClose]);

  // Buttons elsewhere (hero, closing) start the film through a window event, inside their click handler,
  // so the browser still treats play() as user-initiated.
  useEffect(() => {
    if (!playEvent) return;
    const onPlayEvent = () => {
      const v = video.current;
      if (!v) return;
      if (v.paused) v.play().catch(() => {});
      else expand();
    };
    addEventListener(playEvent, onPlayEvent);
    return () => removeEventListener(playEvent, onPlayEvent);
  }, [playEvent, expand]);

  // 'near': start buffering the whole file shortly before the player scrolls into view.
  useEffect(() => {
    if (preload !== 'near') return;
    const v = video.current;
    const fr = frame.current;
    if (!v || !fr) return;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        v.preload = 'auto';
        io.disconnect();
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(fr);
    return () => io.disconnect();
  }, [preload]);

  // Focus: into the dialog as soon as it starts opening; back to the expand button once it has closed.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (phase === 'opening') closeBtn.current?.focus({ preventScroll: true });
    if (phase === 'closed' && wasOpen.current) openBtn.current?.focus({ preventScroll: true });
    wasOpen.current = phase !== 'closed';
  }, [phase]);

  // Keyboard (Escape, Tab containment) and resize while the player is open.
  useEffect(() => {
    if (phase === 'closed') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'Tab') {
        const stops = [closeBtn.current, video.current].filter(Boolean) as HTMLElement[];
        const i = stops.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
      }
    };
    const onResize = () => {
      const s = shell.current;
      if (!s || phaseRef.current === 'closing') return;
      anim.current?.cancel();
      anim.current = null;
      const { f, cx, cy } = layoutOpen();
      s.style.transform = transformAt(f.x - cx, f.y - cy, 1);
      s.style.borderRadius = '0px';
      s.style.boxShadow = dim(1);
      if (phaseRef.current === 'opening') finishOpen();
    };
    const onClick = (e: MouseEvent) => {
      if (shell.current && !shell.current.contains(e.target as Node)) close();
    };
    addEventListener('keydown', onKey);
    addEventListener('resize', onResize);
    document.addEventListener('click', onClick);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('resize', onResize);
      document.removeEventListener('click', onClick);
    };
  }, [phase, close, finishOpen]);

  // Cleanup on unmount: never leave the page locked or inert.
  useEffect(
    () => () => {
      clearTimeout(fallback.current);
      anim.current?.cancel();
      lockScroll(false);
      undoInert.current?.();
    },
    [],
  );

  const isOpen = phase !== 'closed';
  const canExpand = showExpand ?? inlineControls;
  return (
    <div ref={frame} className={`${styles.frame} ${className ?? ''}`} style={{ borderRadius: radius }}>
      <div
        ref={shell}
        className={styles.shell}
        role={isOpen ? 'dialog' : undefined}
        aria-modal={isOpen ? true : undefined}
        aria-label={isOpen ? tx(label) : undefined}
      >
        <video
          ref={video}
          src={src}
          poster={poster}
          controls={inlineControls || isOpen}
          playsInline
          onClick={inlineControls ? undefined : (e) => { if (e.currentTarget.paused) e.currentTarget.play().catch(() => {}); }}
          preload={preload === 'auto' ? 'auto' : 'metadata'}
          // `play` fires only on a paused → playing transition, so closing while it plays does not re-expand.
          onPlay={expandOnPlay ? expand : undefined}
          aria-label={tx(label)}
          className={styles.video}
        />
        <button
          ref={closeBtn}
          type="button"
          onClick={close}
          aria-label={tx(l('Close', '关闭'))}
          tabIndex={isOpen ? 0 : -1}
          className={`${styles.close} ${phase === 'open' || phase === 'opening' ? styles.closeOn : ''}`}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <button
        ref={openBtn}
        type="button"
        onClick={expand}
        aria-label={tx(l(`Expand to watch: ${label.en}`, `展开观看：${label.zh}`))}
        hidden={isOpen || !canExpand}
        className={`${styles.expand} ${expandAt === 'bottom' ? styles.expandBottom : ''} ${actionClassName ?? ''}`}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M9.5 2H14v4.5M6.5 14H2V9.5M14 2L9 7M2 14l5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span><T v={l('Expand', '展开')} /></span>
      </button>
    </div>
  );
}
