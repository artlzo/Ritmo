# Ritmo: where everything lives

One product with two apps and one website. Tools live outside the project.
Read this first in every session, in either app.

| Piece | What it's for | Where it lives | Saved in git? |
|---|---|---|---|
| **Ritmo Mac** | The product: song charts, sets, the groove panel, the groove library | `~/Glaze/Ritmo/sources` (open it in Glaze) | Yes, Glaze keeps its history |
| **Ritmo Web** | The quick tool: build a groove, copy the notation, paste it into Figma. Also the engine reference (`engine/`) | `~/Desktop/Personal Projects/ritmo` (this repo, github.com/artlzo/ritmo) | Yes |
| **Website** (to build) | A page showing how Ritmo works, with the animated demos | `ritmo/site/` (this repo) | Yes, once it exists |
| **Demos** (temporary spot) | Two animated demos: groove to Figma, and the settings | `ritmo/.claude/skills/stageshow/examples/ritmo-*` | **No.** Move them into `site/` |
| **Tools** | Skills such as Stageshow and create-canvas | Should be `~/.claude/skills`, not inside a project | Not needed |

## Rules (for Arturo and for Claude)

1. **One home per session.** At the start, name the home the session works in: Mac, Web or Website. Anything else that comes up goes on the Next list below, not into the code.
2. **Never a new place.** New work goes into one of the homes above. Claude never creates a new folder, project or location without asking first.
3. **If git doesn't track it, it's disposable.** Anything worth keeping lives in a tracked home.
4. **Tools aren't projects.** Skills and plugins live in `~/.claude/skills`, never inside an app's folder.
5. **Which app?** Features for rehearsals and gigs go in Mac. The quick groove-to-Figma tool is Web. If you're unsure, ask; don't guess.
6. **End every session here.** Update Now: what changed, where it landed, and what's next.

## Now

Last updated 2026-12-04.

- **Layout explorations (branch `dawgie`, 2026-12-04, not merged).** Web: four ways to group the controls, live in the app on desktop — ⋯ › Layout, or `?layout=a|b|c|d`. A Sidebar (settings on the left in Groove / Practice / Mixer sections, a playbar over the sheet), B Inspector (transport in the top bar, settings in a tabbed panel on the right), C Toolbar (one top bar: transport tray, then 4/4 · 1/16 ▾ · Practice ▾ · Mixer ▾), D Library (saved + example grooves as small engine-rendered sheets on the left, saved in `localStorage` `ritmo.saved`; inspector on the right; a playbar over the sheet; a song strip of sections under the grid, `localStorage` `ritmo.song` — the grid edits the selected section; Play doesn't run the whole song yet). In every layout: Stickings and Toms rows are added from a ＋ under the grid's row labels; an undo · redo … Clear bar sits over the grid; Practice = permutations only. Mixer: volume + mute per voice, `localStorage` `ritmo.mix` (`app/mixer.js`). All in `app/layouts.js`. **Arturo picked C (2026-12-04): on this branch C is now the desktop default** (`?layout=current` = the original); A, B, D stay in ⋯ › Layout and are frozen at git tag `layouts-abcd`. C polish from his review: title/author shown as text in the top bar with a pencil that opens a "Score details" modal; Play on its own; cleaner BPM field; metronome toggle + ▾ as one chip; undo · redo · Clear moved under the grid, on the ＋ add-row line; Share outlined; focus rings only on keyboard focus. Then (tested in the browser): C's toolbar stays dead center whatever the title's length (title · author on one line); Practice/Mixer/Share go icon-only under 1280px and Copy image under 1080px so nothing overlaps; A and D have the playbar on top. Comparison: https://claude.ai/artifact/DomswH7NQzqzdw6LB2FB5e; screenshots of every layout (light/dark, key menus open) are also in the Paper file "Ritmo" on the page "Layouts (dawgie)", one row per layout, newest on top — https://app.paper.design/file/01M8KXKCH45MVEXGZF433HKRYK/p-4-0 (screenshots), plus one editable rebuild of D in light, "D · Library — editable (light)", at the end of the D row (real layers, Ritmo's colors and type; notation as engine SVGs; the Swing slider is still missing — Paper's weekly MCP limit hit 2026-12-04)
- **Type, spacing and shadows (merged to main 2026-12-04).** Web: closer to shadcn. Four type sizes as tokens (12 / 14 / 16 / 18), popover titles at 14px/600 in the primary color, field labels as a new `.pop-sub`, grays that pass WCAG AA in both themes (`--mut` #6e6e6e / #A1A1AA), selected segments a white pill instead of black. Arturo picked 14px body. Then spacing on a 4px grid: panels 16px padding, bare menus 4px, every row 32px (40 on phones), controls 36px. Then shadows on a four-step scale (`--sh-xs/sm/md/lg`): popovers lg, small menus md, raised bits sm, controls xs. Before/after: https://claude.ai/artifact/DGBxTAV4KH1CBzARoWtZea
- **Phone polish (2026-12-03).** Web: the sheet is at most 800px wide (one measure per staff line on desktop now), the phone toolbar has even padding and clears the home bar, and the score fields are 16px on phones so iPhone doesn't zoom; top-bar popovers open as a centered card on phones.
- **Dark mode (merged to main 2026-12-03).** Web: the UI chrome goes dark; the sheet stays white paper, so the notation and the copied image look the same. ⋯ menu → Appearance: System (default) / Light / Dark, saved as `localStorage` `ritmo.theme`. All chrome colors are now CSS variables in `app/styles.css` (ready for a Graphical UI theme later). Same branch: more room under a groove title, each measure's ✕ at its top-right corner (hover fades what it removes), the ＋ level with the snare row.
- **First-run onboarding (merged to main 2026-12-02).** Web: a centered welcome card, then 3 coach marks on the real controls for first-time visitors (write the groove, hear it, copy it and paste it anywhere you write music; no Figma mention). Shown once (`localStorage` `ritmo.onboarded`); `?onboarding` shows it again. Arturo picked coach marks over a carousel and a single card.
- **New web layout (merged to main 2026-12-02).** Web: the Paper "Web" page layout — gray desk, the notation on a white sheet, the grid docked in a white panel at the bottom with a "Hide grid" tab. Arturo picked layout 1 (2026-12-02): the compact toolbar (Play · BPM · "4/4 · 1/16" · Copy · ⋯) centered in the top bar on desktop, at the bottom on phones; the Edit/View switch is gone. Also: editing while playing no longer jumps back to the start.

- **Done.** Mac: the groove library, the measure ⋯ menu (Duplicate, Clear, Remove), and the groove editor polish. Demos: groove to Figma, and the settings (tempo, time signature, toms), both on a lavender background.
- **Paper copy (2026-11-29).** A static HTML copy of the Mac groove editor (real engine notation, inline styles, flex only) now lives in the Paper file "Ritmo" → page "Glaze App" → artboard "Ritmo Mac — Groove editor" (real engine notation as vectors, editable grid layers).
- **Web cleanup (2026-11-29).** The legacy Groove Scribe app and everything only it used are gone (in git history). `index.html` is split into `app/` files, the engine moved to `engine/`, the 17 samples to `samples/`, and the icons are a local sprite. The GitHub repo and this folder are now named `ritmo`.
- **Next.** Website: move the two demos out of the Stageshow folder into `site/`, then build one page.
- **Open question.** Long term, does Ritmo Web stay a separate tool, or become just the website plus the engine?
