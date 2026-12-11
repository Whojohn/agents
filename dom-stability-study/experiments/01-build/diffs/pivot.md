### Table A — main matrix (nav region: TopNav + SideMenu, 26 elements)

Cell = class-token change rate (changed/total B0 tokens); for Vue also `dv` = data-v-* attribute change rate. `0` = nothing changed. id / other data-* / aria-* changes would be flagged explicitly (none occurred).

| variant | prod B0 vs B0' | prod B0 vs B1 | prod B0 vs B2 | dev B0 vs B0' (restart) | dev B0 vs B1 | dev B0 vs B2 |
|---|---|---|---|---|---|---|
| react-cssmodules | 0 | 0 | **50.0%** (14/28) | 0 | 0 | **50.0%** (14/28) |
| react-styled | 0 | 0 | **1.9%** (1/52) | 0 | 0 | **1.9%** (1/52) |
| react-emotion | 0 | 0 | **3.8%** (1/26) | 0 | 0 | **3.8%** (1/26) |
| vue-scoped | 0 / dv 0 | 0 / dv 0 | 0 / dv **46.4%** (13/28) | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |
| react-tailwind | 0 | 0 | **1.3%** (1/79) | 0 | 0 | **1.3%** (1/79) |
| react-cssmodules-pattern (extra) | 0 | 0 | 0 | 0 | 0 | 0 |
| react-cssmodules-lightningcss (extra) | 0 | 0 | 0 | 0 | 0 | 0 |
| svelte-scoped (extra) | 0 | 0 | 0 | 0 | 0 | 0 |
| vue-scoped-filepath (extra) | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |

### Table B — extra comparisons

| variant | prod B0 vs B3 (non-visual edit of nav source) | dev B0 vs B3 | live-HMR B0→B1 | live-HMR B0→B2 | dev/B0 vs prod/B0 | prod B0 vs B0cwd (build cwd ≠ root) | prod B0 vs B0reloc (other abs. path) |
|---|---|---|---|---|---|---|---|
| react-cssmodules | **50.0%** (14/28) | **50.0%** (14/28) | 0 | **50.0%** (14/28) | 0 | 0 | 0 |
| react-styled | **100.0%** (52/52) | **100.0%** (52/52) | 0 | **50.0%** (26/52) | 0 | 0 | 0 |
| react-emotion | 0 | 0 | 0 | **3.8%** (1/26) | 0 | 0 | 0 |
| vue-scoped | 0 / dv **46.4%** (13/28) | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 | 0 / dv **100.0%** (28/28) | 0 / dv 0 | 0 / dv 0 |
| react-tailwind | 0 | 0 | 0 | **1.3%** (1/79) | 0 | 0 | 0 |
| react-cssmodules-pattern | 0 | 0 | 0 | 0 | 0 | **100.0%** (28/28) | 0 |
| react-cssmodules-lightningcss | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| svelte-scoped | 0 | 0 | 0 | 0 | 0 | **48.1%** (26/54) | 0 |
| vue-scoped-filepath | 0 / dv 0 | 0 / dv 0 | n/a | n/a | 0 / dv 0 | 0 / dv 0 | 0 / dv 0 |

### Table C — determinism controls (prod dist byte-identity)

| variant | B0' | B0cwd | B0reloc | B1 | B2 | B3 |
|---|---|---|---|---|---|---|
| react-cssmodules | true | true | true | false | false | false |
| react-styled | true | true | true | false | false | false |
| react-emotion | true | true | true | false | false | false |
| vue-scoped | true | true | true | false | false | false |
| react-tailwind | true | true | true | false | false | true |
| react-cssmodules-pattern | true | false | true | false | false | true |
| react-cssmodules-lightningcss | true | true | true | false | false | true |
| svelte-scoped | true | false | true | false | false | true |
| vue-scoped-filepath | true | true | true | false | false | true |

ariaSnapshot(body) differs in 0 of 115 comparisons.
