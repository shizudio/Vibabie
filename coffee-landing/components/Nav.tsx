import { useEffect, useState } from 'react';
import { useInLanding } from '../hooks/useInLanding';
import { useRafScroll } from '../hooks/useRafScroll';
import { l, T, type L } from '../i18n/t';
import styles from './Nav.module.css';

type Props = {
  links: { href: string; label: L }[];
  homeHref?: string;
};

export function Nav({ links, homeHref = '#top' }: Props) {
  const inside = useInLanding();
  const [open, setOpen] = useState(false);
  useRafScroll(() => {
    const stack = document.elementsFromPoint(Math.round(innerWidth / 2), 26);
    const dark = stack.some((node) => node instanceof Element && !!node.closest('[data-nav-tone="dark"]'));
    const next = dark ? 'dark' : 'light';
    const root = document.querySelector<HTMLElement>('.coffee-site');
    if (root && root.dataset.bar !== next) root.dataset.bar = next;
  });
  useEffect(() => {
    if (!inside) setOpen(false);
  }, [inside]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div role="navigation" aria-label="SHIZUDIO" className={`${styles.nav} ${inside ? '' : styles.off}`} aria-hidden={inside ? undefined : true} inert={inside ? undefined : ('' as unknown as boolean)}>
      <div className={styles.inner}>
        <a href={homeHref} className={styles.logo}>SHIZUDIO</a>
        <div className={styles.right}>
          <button
            type="button"
            className={styles.menuBtn}
            aria-expanded={open}
            aria-controls="site-nav-links"
            onClick={() => setOpen((v) => !v)}
          >
            <T v={open ? l('Close', '关闭') : l('Menu', '菜单')} />
          </button>
          <div id="site-nav-links" className={`${styles.links} ${open ? styles.linksOpen : ''}`}>
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                                onClick={() => setOpen(false)}
              >
                <T v={link.label} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
