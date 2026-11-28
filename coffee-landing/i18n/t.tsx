export type L = { en: string; zh: string };
export const l = (en: string, zh: string): L => ({ en, zh });

/**
 * Bilingual text for server and client components alike. Both languages are in the DOM; globals.css hides
 * the inactive one (display: none also removes it from the accessibility tree). `.t` is display: contents,
 * so the visible span does not change the surrounding layout.
 */
export function T({ v }: { v: L }) {
  return (
    <>
      <span className="t" lang="en">{v.en}</span>
      <span className="t" lang="zh-CN">{v.zh}</span>
    </>
  );
}
