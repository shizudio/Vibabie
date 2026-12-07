# Agent-prose inventory

Evaluation record of unstructured agent-facing text in this repo. Not a workflow.

Measured before the enforcement commit, on `main` at `2d76cc483feeb56fed41ce0a4aac2bb2019fb066`. No `.cursor/rules/` and no `.cursor/skills/` existed. Byte sizes are `wc -c`.

## Files

| File | Bytes before | Disposition |
|---|---:|---|
| `AGENTS.md` | 3313 | Shrunk. Stack, script index, and house-rule list removed. |
| `CLAUDE.md` | 3011 | Shrunk. Dead worktree instructions and missing skill routes removed. |
| `AGENT_POLICY.md` | 4874 | Moved to `.claude/skills/orchestrate/SKILL.md` and shortened. |
| `DESIGN.md` | 8860 | Token tables removed. They restated or contradicted `style.css`. |
| `design-system-export.md` | 17992 | Deleted. Restated `style.css`. Nothing else referenced it except one comment. |
| `.claude/skills/field-note/SKILL.md` | 4263 | Shrunk to the judgment the script does not enforce. |
| `.claude/skills/portrait/SKILL.md` | 5024 | Shrunk. Flag behaviour moved into `add-portrait.js`. |
| `docs/location-automation.md` | 4833 | API contract removed. Shortcut steps kept. |
| `docs/photodump-automation.md` | 6556 | API contract and UI retelling removed. Shortcut steps kept. |
| `coffee-landing/README.md` | 1469 | Kept. Fork notes for a re-sync. Not always loaded. |
| `public/assets/types/CREDITS.md` | 755 | Kept. Image provenance, not an agent rule. |

Before total: 60950 bytes. There is no second copy of these rules under `.cursor/`.

## Claims

### Restated code or config (removed)

- Vite multi-page entries live in `vite.config.js` `rollupOptions.input`. A page missing there is not built. That is Vite.
- `cleanUrls: true` in `vercel.json`.
- Content JSON under `public/` is what the page modules fetch.
- `npm run dev` is the `dev` script in `package.json`.
- React and Tailwind "are not wired in" is false for `coffee.html`, which is a React island, and stale as a blanket claim.
- Field Notes index is generated and gitignored (`public/field-notes-data/index.json`). The plugin already used the filename as the slug.
- Portrait optimisation, 25MB cap, ffmpeg, and "do not copy the previous clip" are the body of `add-portrait.js`.
- Location and photodump request shapes, status codes, token length, and "browser code must not contain the token names" are `api/location.js`, `api/photodump.js`, and `tests/`.
- `design-system-export.md` and the colour, type, and spacing tables in `DESIGN.md` copied tokens. Several (`--bone`, ultramarine as a second accent, Instrument Sans retired) contradict `:root` in `style.css`.
- CLAUDE.md routed to `/office-hours`, `/plan-ceo-review`, and the other gstack commands. Those skills are not in this repo.
- CLAUDE.md told agents to serve a worktree at `.claude/worktrees/practical-solomon-0e623d/`. That directory is gone.

### Converted into checks (prose removed)

Each of these fails on a real violation in `tests/house-rules.test.js`. The failure text names `checks/house-rules.js` or `add-portrait.js`.

| Claim | Check | Failure that was run |
|---|---|---|
| No em dash in Field Notes copy | `fieldNoteProblems` inside `field-note-new.js` and `vite-plugin-field-notes.js` `buildIndex` | `field-note-new.js` with an em dash in the title exits 1 and writes no file. `buildIndex` throws on a note whose `what` contains an em dash. |
| Creator and creator URL required | same | Scaffold without `--creator` exits 1 and writes no file. |
| Thumbnail must be a local `/field-notes-media/` path | same | Fixture with `https://example.com/stolen.png` is rejected. |
| Slug is the filename | same | Fixture whose `slug` field disagrees with the filename is rejected. |
| Credit markup on the card, under the title, and in the closing block | `creditMarkupProblems` | Looks for `creatorUrl`, `fn-by-name`, `fn-inline-link`, and `'Credit'` in the two renderers. |
| Generated index stays gitignored | `indexIgnored` | Requires that exact gitignore line. |
| No italic face | `italicProblems` | `font-style: italic` and a Google Fonts URL with an italic axis are rejected. Roman-only `ital@0` is not. `style.css` must keep the `em, i, cite, address, dfn, var, blockquote, q` backstop. |
| Do not hijack wheel or touch | `unexpectedScrollHijacks` | A `wheel` listener with `preventDefault` and `passive: false` is detected. `art.js`, `photodump.js`, and `photodump-gesture.js` are the only current hits and are allowlisted because changing them would change the live gesture. |
| Crimson is not decoration | `decorativeCrimson` against `checks/crimson-baseline.json` | `p.lede { color: var(--crimson) }` is rejected. Links, buttons, inputs, hover, focus, and badges pass. 33 existing non-interactive uses are grandfathered so the live CSS does not have to be restyled. |
| Update tokens stay out of browser sources | `tokenLeakFiles` | A source string containing `LOCATION_UPDATE_TOKEN` is detected. Current browser sources have none. |
| Portrait alt is required | `add-portrait.js` exits 1 before it reads the image | `node add-portrait.js /tmp/not-a-portrait.png` exits 1, names `add-portrait.js`, and leaves `portrait-manifest.json` unchanged. |

`npm test` is `node --test tests/*.test.js`. The existing location and photodump tests still pass (81 tests).

Italic scanning skips unshipped files that already use italic and are not in `vite.config.js` input: `v2.css`, `v2.html`, `solmi-compare.html`, `solmi-restyle.html`, `index.lithos-backup.html`, plus `design/`, `client-handoff/`, and `src/`. Shipped pages are scanned. `solmi-landing.html` sets `font-style: normal` on its `<i>` hooks.

`<em>` in `flowers.html` and icon `<i>` elements stay. The backstop forces them upright. Banning the tags would edit published copy.

### Judgment left in place

These files are not enforced by a check. The ablation decides whether they stay. This inventory does not restate them.

- Root files: branch targets, deploy timing, dev-server port.
- `.claude/skills/field-note/SKILL.md`
- `.claude/skills/portrait/SKILL.md`
- `.claude/skills/orchestrate/SKILL.md`
- `DESIGN.md`
- `docs/location-automation.md` and `docs/photodump-automation.md` (human setup steps only; the request contract is in the API tests)
- `coffee-landing/README.md`

`style.css` lost one comment that pointed at the deleted export. No rule, selector, or value changed.
