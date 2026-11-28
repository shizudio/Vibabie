import { conceptNotice } from '../data/landing';
import { T } from '../i18n/t';
import styles from './Footer.module.css';

export function Footer({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  return (
    <footer className={`${styles.footer} ${tone === 'dark' ? styles.dark : ''}`}>
      <span><T v={conceptNotice} /></span>
      <span>SHIZUDIO · 2026</span>
    </footer>
  );
}
