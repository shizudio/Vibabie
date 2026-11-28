import styles from './SectionHead.module.css';

type Props = {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  id?: string;
  body?: React.ReactNode;
  /** 'std' = clamp(34,5vw,64) · 'md' = clamp(30,4.4vw,56) */
  size?: 'std' | 'md';
  gap?: 10 | 12;
  reveal?: boolean;
  tone?: 'light' | 'dark';
};

export function SectionHead({ eyebrow, title, id, body, size = 'std', gap = 12, reveal = false, tone = 'light' }: Props) {
  const r = (n: number, fade = false) => (reveal ? { 'data-reveal': n, ...(fade ? { 'data-reveal-kind': 'fade' } : {}) } : {});
  return (
    <div className={`${styles.head} ${gap === 10 ? styles.gap10 : ''}`}>
      <span className={styles.eyebrow} {...r(0, true)}>{eyebrow}</span>
      <h2 id={id} className={size === 'md' ? styles.h2md : styles.h2} {...r(1)}>{title}</h2>
      {body && <p className={`${styles.body} ${tone === 'dark' ? styles.dark : ''}`} {...r(2, true)}>{body}</p>}
    </div>
  );
}
