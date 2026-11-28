import { createRoot } from 'react-dom/client';
import { Footer } from './components/Footer';
import { LangToggle } from './components/LangToggle';
import { Loop } from './components/Loop';
import { Nav } from './components/Nav';
import { Opportunity } from './components/Opportunity';
import { Process } from './components/Process';
import { RevealRoot } from './components/RevealRoot';
import { Sensing } from './components/Sensing';
import { SharedHead } from './components/SharedHead';
import { Stability } from './components/Stability';
import { Statement } from './components/Statement';
import { Users } from './components/Users';
import { UxStills } from './components/UxStills';
import { LAdaptive } from './components/landing/LAdaptive';
import { LBrewing } from './components/landing/LBrewing';
import { LClosing } from './components/landing/LClosing';
import { LDesign } from './components/landing/LDesign';
import { LHandcraft } from './components/landing/LHandcraft';
import { LHero } from './components/landing/LHero';
import { LMethods } from './components/landing/LMethods';
import { LParts } from './components/landing/LParts';
import { LPreferences } from './components/landing/LPreferences';
import s from './components/landing/Landing.module.css';
import { inside, siteNav } from './data/landing';
import { LangProvider } from './i18n/lang';
import { T } from './i18n/t';
import { rootCssVars } from './lib/motion';
import styles from './page.module.css';
import './coffee-site.css';

/*
 * The SHIZUDIO coffee concept site (github.com/shizudio/Shizudio-Coffee, main @ 95d2ee5), rendered in place on
 * coffee.html instead of in an iframe, so the project intro and the concept share one document and one scroll.
 *
 * Both of its pages are here, in order: the product landing (src/app/page.tsx), then "Inside the idea"
 * (src/app/thinking/page.tsx) as a final chapter at #inside, which the landing's Inside links now point to.
 */
function Concept() {
  return (
    <div className={styles.root}>
      <LangToggle />
      <Nav links={siteNav('')} homeHref="#top" />
      <div>
        <LHero />
        <LBrewing />
        <LHandcraft />
        <LAdaptive />
        <LMethods />
        <LPreferences />
        <LDesign />
        <LParts />
        <LClosing />
      </div>
      <div id="inside">
        <header className={s.think}>
          <p className={s.label}>SHIZUDIO</p>
          <h2 className={s.hSection}><T v={inside.title} /></h2>
          <p className={s.intro}><T v={inside.intro} /></p>
        </header>
        <Statement />
        <Opportunity />
        <Process />
        <Users />
        <UxStills />
        <Loop />
        <Sensing />
        <Stability />
        <SharedHead />
        <div className={s.thinkFoot}><Footer /></div>
      </div>
      <RevealRoot />
    </div>
  );
}

const mount = document.getElementById('coffee-landing');
if (mount) {
  // Motion tokens as CSS custom properties (the original injected these on :root in layout.tsx).
  const vars = document.createElement('style');
  vars.textContent = rootCssVars().replace(/^:root\{/, '.coffee-site{');
  document.head.append(vars);
  createRoot(mount).render(
    <LangProvider>
      <Concept />
    </LangProvider>,
  );
}
