# coffee-landing

The SHIZUDIO coffee concept site, rendered natively on `coffee.html` (a React island), so the project
intro and the concept share one document and one scroll. It replaced an iframe of
shizudiocoffee.vercel.app, whose scroll handoff stalled mid-gesture.

Source: github.com/shizudio/Shizudio-Coffee, `main` @ 95d2ee5. Assets live in `public/work/coffee/assets/`.

Changes from the source, so a later re-sync knows what to redo:
- `@/` imports made relative; `/assets/` paths now `/work/coffee/assets/`.
- `next/image` replaced by a plain `<img>` in `components/FadeImage.tsx` (same `fill` and 900/2400 w srcset).
- `react-dom` `preload` of the hero poster moved to a `<link rel="preload">` in `coffee.html`.
- Language state lives on `.coffee-site[data-lang]`, not `<html>`; it follows the shizudio site language
  unless chosen in the landing (`i18n/lang.tsx`). The page title is left alone.
- `html[data-lang|data-bar]` selectors scoped to `.coffee-site`. `globals.css` became `coffee-site.css`,
  scoped, and undoes shizudio's `* { margin: 0; padding: 0 }` reset inside the landing.
- The bar and language toggle only show while the landing is under the top of the viewport
  (`hooks/useInLanding.ts`). The bar is a `div role="navigation"` because style.css styles every `<nav>`.
- `/thinking` ("Inside the idea") is a final chapter at `#inside` (`main.tsx`); links point there.
- The hero headline is an `h2`; the page's `h1` is the project title.
