import { useLang } from '../i18n/lang';
import { useInLanding } from '../hooks/useInLanding';
import styles from './LangToggle.module.css';

/** Always visible, top right (the nav only appears after the hero). Shows the language you would switch to. */
export function LangToggle() {
  const { lang, toggle } = useLang();
  const on = useInLanding();
  return (
    <button
      type="button"
      onClick={toggle}
      className={`${styles.toggle} ${on ? '' : styles.off}`}
      tabIndex={on ? undefined : -1}
      aria-hidden={on ? undefined : true}
      aria-label={lang === 'en' ? '切换到中文' : 'Switch to English'}
      lang={lang === 'en' ? 'zh-CN' : 'en'}
    >
      <span aria-hidden="true">{lang === 'en' ? '中文' : 'EN'}</span>
    </button>
  );
}
