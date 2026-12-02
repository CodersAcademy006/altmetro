# UX rules: before anything new goes on the screen

The app already shows a lot. Every new thing takes space and attention from what is there. Use these rules before you build, and the screen check below before you publish.

## 1. Before you build: answer these

Write the answers in the plan or the commit message.

1. **Who needs it, and for which question?** For example: "a planner asks which line needs more trains". If no one asks the question, do not build it.
2. **Where does it go?** Pick one: a section inside a panel that exists, a map layer, or the line or station panel (Selected tab). A new tab, top button or top-bar number is the last choice.
3. **What does it fold into or replace?** A new top-level item (tab, top button, layer button, top-bar number, ready-made plan) must replace or fold an item that is there now. Today's counts are the limit: 6 top-bar numbers, 5 phone panes, the layer buttons in one Layers box, 7 ready-made plans.
4. **What does the phone show?** Design for a 360 px wide screen first. Say what the phone shows and what it leaves out.
5. **Can an agent get it?** Describe it in `src/features.js` (the agent test checks this).

## 2. How new things show

- **Closed or folded at the start.** Long lists fold (like the line groups), long sections open on a tap, layers start off. The first screen must not grow.
- **One idea per section.** A section has a short title, the number that matters first, then the detail.
- **Numbers carry units and a source.** Every new data source gets a row in `city.json` about.sources in the same change.
- **No new colours for meaning** without a key. Green is better, red is worse, as today.
- **Text:** short sentences, no em-dashes, no text cut off with "…" where the full text is needed to understand it.
- **Tap targets:** at least 40 px high on touch screens. Text boxes at least 16 px font on phones (iPhone Safari zooms in on smaller text).
- **Light and dark:** use the colour variables in `style.css` (`--ink`, `--dim`, `--mute`, `--accent`, `--good`, `--bad`), never fixed colours for text.
- **Motion:** only `transform` and `opacity`, and a `prefers-reduced-motion` rule for anything that moves.
- **Height budgets:** the left panel list starts at about 900 px or less on a laptop; a new City tab section adds at most about 300 px before a "more" fold.

## 3. Before you publish: the screen check (by hand)

Open the local site (`node scripts/serve.mjs`, then http://127.0.0.1:8791/) and take screenshots at these 5 sizes, in dark and in light mode:

| Name | Size (CSS px) |
|---|---|
| Small phone | 360 x 740 |
| Phone | 390 x 844 |
| Sideways phone | 844 x 390 |
| Tablet | 768 x 1024 |
| Laptop | 1400 x 900 |

On each, with the new feature switched on and with the official plan on, look for:

- [ ] nothing is wider than the screen (no sideways scroll)
- [ ] no text is cut off or runs over other text
- [ ] no panel covers another panel or hides the map more than before
- [ ] the phone sheet opens at peek, half and full, and the feature works at each
- [ ] buttons are easy to tap and do not wrap onto two lines
- [ ] no errors in the browser console
- [ ] the first screen (before any tap) is not longer or busier than before

Show the screenshots to Sandeep before publishing. Save them in `output/diagrams/` only if they are needed later.

## 4. Later

An automatic version of section 3 (`scripts/test-ui.mjs`, run by `deploy.sh`) is planned but not built.
