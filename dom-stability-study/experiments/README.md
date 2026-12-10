# DOM locator-signal stability — controlled experiments

Measures which DOM locator signals (class tokens, id, `data-*` / `data-v-*`, `aria-*`, role, text) change
(1) after a rebuild / small source change, (2) for auto-generated ids, (3) across component-library major upgrades.
All data were captured on 2026-12-10 with headless Chromium 158.0.8127.88 driven by Playwright 1.63.0, Node 22.23.5.
Results write-up (Chinese): `../results/experiments.md`.

## Layout

```
experiments/
  capture.mjs          shared capture script (CLI + module)
  compare.mjs          shared comparison script (CLI + module)
  versions.mjs         prints the installed-versions table below
  lib/proc.mjs         run/start/stop helpers (servers are stopped by their own PID / process group only)
  lib/serve-static.mjs minimal static server used instead of `vite preview`
  exp1-build/          Experiment 1 – build stability
    schemes/<scheme>/  one Vite project per styling scheme (src/ is always the B0 state)
    states.mjs         the exact source edits that define B1, B2, B3a, B3b
    run.mjs            build/serve/capture loop; analyze.mjs → comparisons/, summary.md, summary.json
    captures/<scheme>-<prod|dev>-<state>.json, <scheme>-dev-hmr.json
  exp2-ids/            Experiment 2 – auto-generated ids
    <project>/         react19-useid, react18-useid, mui, radix, radix-react18, element-plus, antd
                       (+ react190-/react191-/react192-useid: same src as react19-useid, only to record the useId format)
    run.mjs, analyze.mjs → summary.md, summary.json; captures/<project>-<run1|run2|run3|extra>.json
  exp3-upgrade/        Experiment 3 – major-version upgrades
    <project>/         antd4, antd5, antd6, element-ui, element-plus, mui7, mui9
    run.mjs, analyze.mjs → comparisons/, summary.md, summary.json; captures/<project>-<prod|prod-run2|dev>.json
```
`node_modules/`, `dist/`, `builds/` and `*.log` are git-ignored (`.gitignore`). Every project keeps its
`package.json` (exact versions) and `package-lock.json`.

## Reproduce

Prerequisites: Node ≥ 22.12, Playwright resolvable via `NODE_PATH` (here the global install
`/usr/local/lib/node_modules_global`, browsers in `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`; no project installs Playwright).
Ports used: 5101 (exp1 static), 5102 (exp1 vite dev), 5103 (exp2 static), 5104 / 5105 (exp3 static / vite dev).
Everything runs strictly sequentially (one build or server at a time).

```bash
cd experiments
# install exact locked dependencies of every project
for d in exp1-build/schemes/* exp2-ids/*/ exp3-upgrade/*/; do [ -f "$d/package-lock.json" ] && (cd "$d" && npm ci --no-audit --no-fund); done

# Experiment 1 (≈ 6 schemes × (6 prod + 6 dev states + 1 HMR run))
node exp1-build/run.mjs                       # options: --schemes css-modules,vue-scoped --modes prod,dev,hmr --states B0,B2
node exp1-build/analyze.mjs                   # → exp1-build/summary.md, comparisons/*.md|json

# Experiment 2
node exp2-ids/run.mjs                         # option: --projects antd,mui
node exp2-ids/analyze.mjs                     # → exp2-ids/summary.md

# Experiment 3
node exp3-upgrade/run.mjs                     # options: --projects antd4,antd5 --modes prod,dev
node exp3-upgrade/analyze.mjs                 # → exp3-upgrade/summary.md, comparisons/*.md|json

# ad-hoc use of the shared tools
node capture.mjs --url http://127.0.0.1:5101/ --exp exp1-build --variant my-test \
     --region topnav='[data-exp-region="topnav"]' [--steps steps.json]
node compare.mjs --a exp1-build/captures/css-modules-prod-B0.json --b exp1-build/captures/css-modules-prod-B2.json#initial \
     [--region topnav] [--out /tmp/cmp]
```

### What capture.mjs records
Fresh browser context per capture (viewport 1280×800); `goto(url, {waitUntil:'networkidle'})` + 1 s; then for every
region: each **descendant** element of the region root as `{path (tag:nth-of-type chain from the region root), depth,
tag, text (whitespace-collapsed, first 80 chars, excluding <style>/<script>), ownText, id, classList, attrs (all
attributes; style replaced by styleLen), styleLen, visible}`, plus region `outerHTML` and Playwright `ariaSnapshot()`;
and a summary of all `<style>` tags (count, `data-styled`, `data-emotion`, `data-vite-dev-id`, `data-css-hash`, …) and
`<link rel=stylesheet>`. Optional steps (`click`, `hover`, `press`, `wait`, `mouseAway`, `hook`, `snapshot`) add labelled
snapshots in the same page.

### Region wrappers (do not influence measurements)
Regions are located through experimenter-owned wrappers `<div data-exp-region="topnav|sidemenu|content|footer|main|extra">`
placed OUTSIDE the components under test. The wrapper element itself is never dumped (only its descendants), it has
no class and no style, and in the Vue projects the parent `App.vue` has **no** `<style scoped>`, so the wrappers carry
no `data-v-*` attribute and no parent scope id leaks onto the component roots. In Exp 2 the region `portals` is
`<body>` minus `#root/#app/script/style/noscript/link`, i.e. everything portalled/teleported to `<body>`.

### compare.mjs alignment
Per region: (1) same path + tag + text, (2) remaining: same tag + same non-empty text, (3) remaining: same path + tag.
For each aligned pair and attribute kind (`classTokens`, `id`, `dataV` = names of `data-v-*`, `dataOther`, `aria`,
`idref` = aria-controls/-labelledby/-describedby/-owns/-activedescendant/for, `role`, `text`, `otherAttrs`, `styleLen`)
it counts changed elements; class tokens are also counted at token level (removed / added / "reassigned" = a new token
that existed in the old capture on a different element). Also reports distinct-token vocabularies, tag-sequence LCS
ratio, max depth, role and id counts. Output: JSON + markdown table.

## Experiment-specific notes
* Exp 1 states (see `exp1-build/states.mjs`): B0 original; B0' (`B0p`) identical rebuild; B1 footer background colour;
  B2 top-nav header background colour (Tailwind: `bg-gray-800`→`bg-gray-900`, i.e. the style change *is* a class
  change); B3a new styled component file imported/rendered before the nav (outside the regions); B3b nav component file
  moved `src/[components/]TopNav.*` → `src/layout/SiteHeader.*` and function renamed. Prod = `vite build` + static server;
  dev = `vite` dev server restarted per state (+ a throw-away warm-up load). HMR = B2 then B1 edit applied on disk
  while the page stays open (`window` marker checks that no full reload happened).
  Tailwind scheme uses **React** + Tailwind 4 via `@tailwindcss/vite`. styled-components is measured both without any
  compiler plugin (`styled-components`) and with `babel-plugin-styled-components` via `@rolldown/plugin-babel`
  (`styled-components-babel`, same sources). Emotion uses the css prop (`jsxImportSource`) without the Emotion babel plugin.
* Exp 2: `run1/run2/run3` = same URL in three fresh contexts (= full reloads); `extra` = `?extra=1`, which inserts one
  additional id-using component (another Tabs; for MUI a TextField) before the measured ones. In each run the dropdown is
  opened/closed/re-opened, the submenu opened/closed/re-opened (Radix: dropdown sub-menu; also NavigationMenu), the
  second tab selected, and finally the measured Tabs unmounted + remounted through a toggle button outside the region.
  No ids are passed manually to any library component.
* Exp 3: identical source per family (antd4/5/6 differ only in `src/antd-css.js`; Element UI vs Plus differ only in
  `<el-submenu>` vs `<el-sub-menu>`; MUI 7/9 identical). antd 4/5/6 all run on React 18.3.1 (antd 4 does not support
  React 19); MUI 7/9 on React 19.3.1. Element UI needs Vue 2.7 + `@vitejs/plugin-vue2` 2.3.4, which supports Vite ≤ 7,
  hence Vite 7.3.8 there. Numbers use the `settled` snapshot (pointer moved away; the initial snapshot of antd4 contained
  a hover class `ant-menu-item-active` because Chromium's pointer starts at (0,0) over the first top-nav item).

## Registry state used to choose versions (npm, 2026-12-10)
`npm view … dist-tags`: react latest 19.3.1 (18.3.1 = last 18.x); vite latest 8.4.2; @vitejs/plugin-react 6.3.1;
@vitejs/plugin-vue 6.1.1; vue latest 3.5.47, v2-latest 2.7.16; styled-components 6.7.0; @emotion/react 11.14.0;
@emotion/styled 11.14.1; tailwindcss / @tailwindcss/vite 4.3.5; @mui/material latest 9.6.0, latest-v7 7.3.11
(no stable 8.x exists on npm: previous major = 7); antd latest 6.7.3, latest-5 5.29.3, latest-4 4.24.16 (no 7.x);
element-plus 2.14.9; element-ui 2.15.14; @radix-ui/react-dropdown-menu 2.2.4, react-tabs 1.2.4,
react-navigation-menu 1.4.4.

## Installed versions (output of `node versions.mjs`)

| project | lockfile | exact installed versions (direct deps) |
|---|---|---|
| exp1-build/schemes/css-modules | package-lock.json | react@19.3.1, react-dom@19.3.1, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp1-build/schemes/emotion | package-lock.json | react@19.3.1, react-dom@19.3.1, @emotion/react@11.14.0, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp1-build/schemes/styled-components | package-lock.json | react@19.3.1, react-dom@19.3.1, styled-components@6.7.0, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp1-build/schemes/styled-components-babel | package-lock.json | react@19.3.1, react-dom@19.3.1, styled-components@6.7.0, vite@8.4.2, @vitejs/plugin-react@6.3.1, @rolldown/plugin-babel@0.3.2, @babel/core@7.29.17, babel-plugin-styled-components@2.4.0 |
| exp1-build/schemes/tailwind | package-lock.json | react@19.3.1, react-dom@19.3.1, vite@8.4.2, @vitejs/plugin-react@6.3.1, tailwindcss@4.3.5, @tailwindcss/vite@4.3.5 |
| exp1-build/schemes/vue-scoped | package-lock.json | vue@3.5.47, vite@8.4.2, @vitejs/plugin-vue@6.1.1 |
| exp2-ids/antd | package-lock.json | react@19.3.1, react-dom@19.3.1, antd@6.7.3, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/element-plus | package-lock.json | vue@3.5.47, element-plus@2.14.9, vite@8.4.2, @vitejs/plugin-vue@6.1.1 |
| exp2-ids/mui | package-lock.json | react@19.3.1, react-dom@19.3.1, @mui/material@9.6.0, @emotion/react@11.14.0, @emotion/styled@11.14.1, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/radix | package-lock.json | react@19.3.1, react-dom@19.3.1, @radix-ui/react-dropdown-menu@2.2.4, @radix-ui/react-tabs@1.2.4, @radix-ui/react-navigation-menu@1.4.4, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/radix-react18 | package-lock.json | react@18.3.1, react-dom@18.3.1, @radix-ui/react-dropdown-menu@2.2.4, @radix-ui/react-tabs@1.2.4, @radix-ui/react-navigation-menu@1.4.4, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/react18-useid | package-lock.json | react@18.3.1, react-dom@18.3.1, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/react19-useid | package-lock.json | react@19.3.1, react-dom@19.3.1, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/react190-useid | package-lock.json | react@19.0.9, react-dom@19.0.9, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/react191-useid | package-lock.json | react@19.1.10, react-dom@19.1.10, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp2-ids/react192-useid | package-lock.json | react@19.2.9, react-dom@19.2.9, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp3-upgrade/antd4 | package-lock.json | react@18.3.1, react-dom@18.3.1, antd@4.24.16, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp3-upgrade/antd5 | package-lock.json | react@18.3.1, react-dom@18.3.1, antd@5.29.3, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp3-upgrade/antd6 | package-lock.json | react@18.3.1, react-dom@18.3.1, antd@6.7.3, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp3-upgrade/element-plus | package-lock.json | vue@3.5.47, element-plus@2.14.9, vite@8.4.2, @vitejs/plugin-vue@6.1.1 |
| exp3-upgrade/element-ui | package-lock.json | vue@2.7.16, element-ui@2.15.14, vite@7.3.8, @vitejs/plugin-vue2@2.3.4 |
| exp3-upgrade/mui7 | package-lock.json | react@19.3.1, react-dom@19.3.1, @mui/material@7.3.11, @emotion/react@11.14.0, @emotion/styled@11.14.1, vite@8.4.2, @vitejs/plugin-react@6.3.1 |
| exp3-upgrade/mui9 | package-lock.json | react@19.3.1, react-dom@19.3.1, @mui/material@9.6.0, @emotion/react@11.14.0, @emotion/styled@11.14.1, vite@8.4.2, @vitejs/plugin-react@6.3.1 |

