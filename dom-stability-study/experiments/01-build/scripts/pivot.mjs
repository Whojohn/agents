#!/usr/bin/env node
// Builds the compact pivot tables used in RESULTS.md from diffs/summary.json.
//   node scripts/pivot.mjs  -> diffs/pivot.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = JSON.parse(fs.readFileSync(path.join(EXP, 'diffs', 'summary.json'), 'utf8'));
const get = (v, mode, cmp) => S.find((r) => r.variant === v && r.mode === mode && r.comparison === cmp);
const fmt = (c) => (c.total === 0 ? '—' : c.changed === 0 ? '0' : `**${((c.changed / c.total) * 100).toFixed(1)}%** (${c.changed}/${c.total})`);
// class token rate; data-v-* rate appended for Vue
function cell(r) {
  if (!r) return 'n/a';
  let s = fmt(r.counts.class);
  if (r.counts.data_v.total) s += ` / dv ${fmt(r.counts.data_v)}`;
  const other = ['id', 'data_other', 'aria'].filter((f) => r.counts[f].changed > 0);
  if (other.length) s += ` / ${other.join(',')} changed!`;
  return s;
}
const MAIN = ['react-cssmodules', 'react-styled', 'react-emotion', 'vue-scoped', 'react-tailwind'];
const EXTRA = ['react-cssmodules-pattern', 'react-cssmodules-lightningcss', 'svelte-scoped', 'vue-scoped-filepath'];
const md = [];
md.push('### Table A — main matrix (nav region: TopNav + SideMenu, 26 elements)', '');
md.push("Cell = class-token change rate (changed/total B0 tokens); for Vue also `dv` = data-v-* attribute change rate. `0` = nothing changed. id / other data-* / aria-* changes would be flagged explicitly (none occurred).", '');
md.push("| variant | prod B0 vs B0' | prod B0 vs B1 | prod B0 vs B2 | dev B0 vs B0' (restart) | dev B0 vs B1 | dev B0 vs B2 |", '|---|---|---|---|---|---|---|');
for (const v of [...MAIN, ...EXTRA]) {
  md.push(`| ${v}${EXTRA.includes(v) ? ' (extra)' : ''} | ${['B0 vs B0p', 'B0 vs B1', 'B0 vs B2'].map((c) => cell(get(v, 'prod', c))).join(' | ')} | ${['B0 vs B0p', 'B0 vs B1', 'B0 vs B2'].map((c) => cell(get(v, 'dev', c))).join(' | ')} |`);
}
md.push('', '### Table B — extra comparisons', '');
md.push('| variant | prod B0 vs B3 (non-visual edit of nav source) | dev B0 vs B3 | live-HMR B0→B1 | live-HMR B0→B2 | dev/B0 vs prod/B0 | prod B0 vs B0cwd (build cwd ≠ root) | prod B0 vs B0reloc (other abs. path) |');
md.push('|---|---|---|---|---|---|---|---|');
for (const v of [...MAIN, ...EXTRA]) {
  md.push(`| ${v} | ${cell(get(v, 'prod', 'B0 vs B3'))} | ${cell(get(v, 'dev', 'B0 vs B3'))} | ${cell(get(v, 'dev-hmr', 'B0 vs B1'))} | ${cell(get(v, 'dev-hmr', 'B0 vs B2'))} | ${cell(get(v, 'dev→prod', 'dev/B0 vs prod/B0'))} | ${cell(get(v, 'prod', 'B0 vs B0cwd'))} | ${cell(get(v, 'prod', 'B0 vs B0reloc'))} |`);
}
md.push('', '### Table C — determinism controls (prod dist byte-identity)', '');
md.push("| variant | B0' | B0cwd | B0reloc | B1 | B2 | B3 |", '|---|---|---|---|---|---|---|');
for (const v of [...MAIN, ...EXTRA]) {
  const d = (c) => {
    const r = get(v, 'prod', c);
    return r ? String(r.build_artifacts_identical) : 'n/a';
  };
  md.push(`| ${v} | ${d('B0 vs B0p')} | ${d('B0 vs B0cwd')} | ${d('B0 vs B0reloc')} | ${d('B0 vs B1')} | ${d('B0 vs B2')} | ${d('B0 vs B3')} |`);
}
const aria = S.filter((r) => r.aria_snapshot_identical === false).length;
md.push('', `ariaSnapshot(body) differs in ${aria} of ${S.length} comparisons.`);
fs.writeFileSync(path.join(EXP, 'diffs', 'pivot.md'), md.join('\n') + '\n');
console.log(md.join('\n'));
