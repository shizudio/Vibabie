import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { L } from './t';

export type Lang = 'en' | 'zh';
const KEY = 'shizudio-coffee-lang';

type Ctx = { lang: Lang; setLang: (l: Lang) => void; toggle: () => void };
const LangContext = createContext<Ctx>({ lang: 'en', setLang: () => {}, toggle: () => {} });


/**
 * English is the default. Visible copy is rendered in both languages and switched by CSS on
 * <html data-lang> (so server components need no language state and nothing flashes); this context
 * is only for strings that must be real text — alt, aria-label, document title.
 */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  // Scoped to the landing container: the shizudio page around it keeps its own <html lang> and title.
  const apply = useCallback((l: Lang) => {
    const el = document.querySelector<HTMLElement>('.coffee-site');
    if (!el) return;
    el.dataset.lang = l;
    el.lang = l === 'zh' ? 'zh-CN' : 'en';
  }, []);

  // A choice made in this landing wins; otherwise follow the shizudio site language (<html class="lang-zh">),
  // including when it is switched from the site menu while the page is open.
  useEffect(() => {
    const site = (): Lang => (document.documentElement.classList.contains('lang-zh') ? 'zh' : 'en');
    let saved: Lang | null = null;
    try {
      const v = localStorage.getItem(KEY);
      saved = v === 'zh' || v === 'en' ? v : null;
    } catch {}
    const first = saved ?? site();
    setLangState(first);
    apply(first);
    const mo = new MutationObserver(() => {
      const l = site();
      setLangState(l);
      apply(l);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, [apply]);

  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l);
      apply(l);
      try {
        localStorage.setItem(KEY, l);
      } catch {}
    },
    [apply],
  );
  const value = useMemo(() => ({ lang, setLang, toggle: () => setLang(lang === 'en' ? 'zh' : 'en') }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Resolve a bilingual string to plain text for attributes (alt, aria-label…). */
export function useT() {
  const { lang } = useLang();
  return (v: L | string) => (typeof v === 'string' ? v : v[lang]);
}

