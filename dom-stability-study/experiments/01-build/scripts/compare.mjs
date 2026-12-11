#!/usr/bin/env node
// Compare captures of experiment 01-build.
//   For every variant and mode: B0 vs B0p (=B0'), B0 vs B1, B0 vs B2 (+ B0 vs B3 when captured).
//   Cross-mode: dev/B0 vs prod/B0.
// Elements are aligned by `path` (structural, class-free). Per attribute family we count
//   total   = number of signals present on the B0 side of matched elements
//   changed = signals of B0 not found unchanged on the other side (removed or value changed)
//   rate    = changed / total
// Families: class token, id, data-v-* (Vue scope attrs), other data-*, aria-*, other attributes.
// Class / data-v changes are also listed as "from -> to" mappings (paired by position on the element).
//
// usage: node scripts/compare.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAP = path.join(EXP_DIR, 'captures');
const OUT = path.join(EXP_DIR, 'diffs');

const load = (v, m, b) => {
  const p = path.join(CAP, v, m, `${b}.json`);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
};

const family = (name) => {
  if (name.startsWith('data-v-')) return 'data_v';
  if (name.startsWith('data-')) return 'data_other';
  if (name.startsWith('aria-')) return 'aria';
  return 'attr_other';
};
const FAMS = ['class', 'id', 'data_v', 'data_other', 'aria', 'attr_other'];

function emptyCounts() {
  return Object.fromEntries(FAMS.map((f) => [f, { total: 0, changed: 0, added: 0 }]));
}

export function compare(a, b) {
  const mapA = new Map(a.elements.map((e) => [e.path, e]));
  const mapB = new Map(b.elements.map((e) => [e.path, e]));
  const matched = [...mapA.keys()].filter((p) => mapB.has(p));
  const onlyA = [...mapA.keys()].filter((p) => !mapB.has(p));
  const onlyB = [...mapB.keys()].filter((p) => !mapA.has(p));
  const counts = emptyCounts();
  const byComponent = {};
  const classMap = new Map();
  const dataVMap = new Map();
  const elementChanges = [];
  let tagMismatch = 0;
  let textChanged = 0;
  let elementsWithClass = 0;
  let elementsClassChanged = 0;
  let elementsAnyChange = 0;

  const bump = (comp, fam, key, n = 1) => {
    counts[fam][key] += n;
    byComponent[comp] ??= emptyCounts();
    byComponent[comp][fam][key] += n;
  };
  const addMap = (m, from, to, comp, p) => {
    const k = `${from}\u0000${to}`;
    if (!m.has(k)) m.set(k, { from, to, elements: 0, components: new Set(), example_path: p });
    const r = m.get(k);
    r.elements++;
    r.components.add(comp);
  };

  for (const p of matched) {
    const ea = mapA.get(p);
    const eb = mapB.get(p);
    const comp = ea.component || 'region';
    if (ea.tag !== eb.tag) tagMismatch++;
    if (ea.text !== eb.text) textChanged++;
    const change = { path: p, tag: ea.tag, component: comp };
    // class tokens
    const ca = ea.classes;
    const cb = eb.classes;
    const sb = new Set(cb);
    const sa = new Set(ca);
    const removed = ca.filter((t) => !sb.has(t));
    const added = cb.filter((t) => !sa.has(t));
    bump(comp, 'class', 'total', ca.length);
    bump(comp, 'class', 'changed', removed.length);
    bump(comp, 'class', 'added', added.length);
    if (ca.length) elementsWithClass++;
    if (removed.length || added.length) {
      elementsClassChanged++;
      change.class = { before: ca, after: cb, removed, added };
      const n = Math.max(removed.length, added.length);
      for (let i = 0; i < n; i++) addMap(classMap, removed[i] ?? '(none)', added[i] ?? '(none)', comp, p);
    }
    // id
    if (ea.id) {
      bump(comp, 'id', 'total');
      if (ea.id !== eb.id) {
        bump(comp, 'id', 'changed');
        change.id = { before: ea.id, after: eb.id };
      }
    } else if (eb.id) {
      bump(comp, 'id', 'added');
      change.id = { before: null, after: eb.id };
    }
    // attributes by family
    const attrChanges = {};
    const dvRemoved = [];
    const dvAdded = [];
    for (const [name, val] of Object.entries(ea.attrs)) {
      const f = family(name);
      bump(comp, f, 'total');
      if (!(name in eb.attrs) || eb.attrs[name] !== val) {
        bump(comp, f, 'changed');
        attrChanges[name] = { before: val, after: name in eb.attrs ? eb.attrs[name] : null };
        if (f === 'data_v') dvRemoved.push(name);
      }
    }
    for (const [name, val] of Object.entries(eb.attrs)) {
      if (!(name in ea.attrs)) {
        bump(comp, family(name), 'added');
        attrChanges[name] = { before: null, after: val };
        if (family(name) === 'data_v') dvAdded.push(name);
      }
    }
    if (Object.keys(attrChanges).length) change.attrs = attrChanges;
    const n = Math.max(dvRemoved.length, dvAdded.length);
    for (let i = 0; i < n; i++) addMap(dataVMap, dvRemoved[i] ?? '(none)', dvAdded[i] ?? '(none)', comp, p);
    if (change.class || change.id || change.attrs || ea.text !== eb.text) {
      elementsAnyChange++;
      elementChanges.push(change);
    }
  }
  // Tokens that vanished from an element but now sit on a DIFFERENT element of the region
  // (e.g. counter-based ids shifting by one): a stale selector would silently hit the wrong node.
  const tokenPathsB = new Map();
  for (const e of b.elements) for (const t of e.classes) {
    if (!tokenPathsB.has(t)) tokenPathsB.set(t, new Set());
    tokenPathsB.get(t).add(e.path);
  }
  const reassigned = new Map();
  for (const ch of elementChanges) {
    for (const t of ch.class?.removed ?? []) {
      const where = tokenPathsB.get(t);
      if (where && where.size) {
        if (!reassigned.has(t)) reassigned.set(t, { token: t, was_on: [], now_on: [...where] });
        reassigned.get(t).was_on.push(ch.path);
      }
    }
  }
  // Class-selector survival (region-scoped): for every element with classes, build the selector
  // ".tok1.tok2..." from its B0 classes and evaluate it against both captures.
  const matchSet = (els, toks) => new Set(els.filter((e) => toks.every((t) => e.classes.includes(t))).map((e) => e.path));
  const survival = { selectors: 0, same_match_set: 0, broken: 0, changed_match_set: 0, wrong_only: 0 };
  const seenSel = new Set();
  for (const e of a.elements) {
    if (!e.classes.length) continue;
    const key = [...e.classes].sort().join('.');
    if (seenSel.has(key)) continue;
    seenSel.add(key);
    survival.selectors++;
    const sa = matchSet(a.elements, e.classes);
    const sb2 = matchSet(b.elements, e.classes);
    const same = sa.size === sb2.size && [...sa].every((x) => sb2.has(x));
    if (same) survival.same_match_set++;
    else if (sb2.size === 0) survival.broken++;
    else {
      survival.changed_match_set++;
      if (![...sa].some((x) => sb2.has(x))) survival.wrong_only++;
    }
  }
  // Single-token selectors ".tok" for every distinct B0 token in the region.
  const tokenSurvival = { selectors: 0, same_match_set: 0, broken: 0, changed_match_set: 0, wrong_only: 0, wrong_only_tokens: [] };
  const tokensA = new Set(a.elements.flatMap((e) => e.classes));
  for (const t of tokensA) {
    tokenSurvival.selectors++;
    const sa = matchSet(a.elements, [t]);
    const sb2 = matchSet(b.elements, [t]);
    const same = sa.size === sb2.size && [...sa].every((x) => sb2.has(x));
    if (same) tokenSurvival.same_match_set++;
    else if (sb2.size === 0) tokenSurvival.broken++;
    else {
      tokenSurvival.changed_match_set++;
      if (![...sa].some((x) => sb2.has(x))) {
        tokenSurvival.wrong_only++;
        tokenSurvival.wrong_only_tokens.push(t);
      }
    }
  }
  const rate = (c) => (c.total ? c.changed / c.total : null);
  const finalize = (m) =>
    [...m.values()]
      .map((r) => ({ ...r, components: [...r.components].sort() }))
      .sort((x, y) => (x.from < y.from ? -1 : 1));
  return {
    elements: { a: a.elements.length, b: b.elements.length, matched: matched.length, only_a: onlyA, only_b: onlyB, tag_mismatch: tagMismatch, text_changed: textChanged },
    counts: Object.fromEntries(FAMS.map((f) => [f, { ...counts[f], rate: rate(counts[f]) }])),
    by_component: Object.fromEntries(
      Object.entries(byComponent).map(([c, cc]) => [c, Object.fromEntries(FAMS.map((f) => [f, { ...cc[f], rate: rate(cc[f]) }]))]),
    ),
    elements_with_class: elementsWithClass,
    elements_class_changed: elementsClassChanged,
    element_class_change_rate: elementsWithClass ? elementsClassChanged / elementsWithClass : null,
    elements_any_change: elementsAnyChange,
    element_any_change_rate: matched.length ? elementsAnyChange / matched.length : null,
    class_selector_survival: survival,
    token_selector_survival: tokenSurvival,
    reassigned_tokens: [...reassigned.values()],
    class_token_mappings: finalize(classMap),
    data_v_mappings: finalize(dataVMap),
    probes: { a: a.probes, b: b.probes },
    element_changes: elementChanges,
  };
}

const pct = (r) => (r === null || r === undefined ? 'n/a' : `${(r * 100).toFixed(1)}%`);
const cell = (c) => (c.total === 0 && c.added === 0 ? '—' : `${c.changed}/${c.total} (${pct(c.rate)})` + (c.added && c.added !== c.changed ? ` +${c.added}` : ''));

function ariaIdentical(variant, modeA, bA, modeB, bB) {
  const pa = path.join(CAP, variant, modeA, `${bA}.aria.yml`);
  const pb = path.join(CAP, variant, modeB, `${bB}.aria.yml`);
  if (!fs.existsSync(pa) || !fs.existsSync(pb)) return null;
  return fs.readFileSync(pa, 'utf8') === fs.readFileSync(pb, 'utf8');
}

function distIdentical(variant, b1, b2) {
  const p = path.join(CAP, variant, 'prod', 'dist-manifests.json');
  if (!fs.existsSync(p)) return null;
  const m = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!m[b1] || !m[b2]) return null;
  return JSON.stringify(m[b1]) === JSON.stringify(m[b2]);
}

function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const variants = fs.readdirSync(CAP).filter((d) => fs.statSync(path.join(CAP, d)).isDirectory()).sort();
  const summary = [];
  for (const v of variants) {
    const md = [`# ${v} — diff details`, '', 'Generated by `scripts/compare.mjs`. Rates = changed / total signals on the B0 side of path-matched elements. `+n` = signals that only exist on the compared side.', ''];
    const pairs = [];
    for (const mode of ['prod', 'dev', 'dev-hmr']) {
      const base = load(v, mode, 'B0');
      if (!base) continue;
      for (const other of ['B0p', 'B0cwd', 'B0reloc', 'B1', 'B2', 'B3']) {
        const o = load(v, mode, other);
        if (o) pairs.push({ mode, a: 'B0', b: other, A: base, B: o });
      }
    }
    const devB0 = load(v, 'dev', 'B0');
    const prodB0 = load(v, 'prod', 'B0');
    if (devB0 && prodB0) pairs.push({ mode: 'dev→prod', a: 'dev/B0', b: 'prod/B0', A: devB0, B: prodB0 });
    for (const pr of pairs) {
      const r = compare(pr.A, pr.B);
      const cmpName = `${pr.a.replace('/', '-')}_vs_${pr.b.replace('/', '-')}`;
      const res = {
        experiment: '01-build',
        variant: v,
        mode: pr.mode,
        comparison: `${pr.a} vs ${pr.b}`,
        build_artifacts_identical: pr.mode === 'prod' ? distIdentical(v, pr.a, pr.b) : null,
        aria_snapshot_identical:
          pr.mode === 'dev→prod' ? ariaIdentical(v, 'dev', 'B0', 'prod', 'B0') : ariaIdentical(v, pr.mode, pr.a, pr.mode, pr.b),
        ...r,
      };
      const dir = path.join(OUT, v, pr.mode === 'dev→prod' ? 'cross-mode' : pr.mode);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${cmpName}.json`), JSON.stringify(res, null, 2));
      summary.push({
        variant: v,
        mode: pr.mode,
        comparison: `${pr.a} vs ${pr.b}`,
        matched: r.elements.matched,
        unmatched: r.elements.only_a.length + r.elements.only_b.length,
        text_changed: r.elements.text_changed,
        counts: r.counts,
        by_component: r.by_component,
        element_class_change_rate: r.element_class_change_rate,
        elements_class_changed: r.elements_class_changed,
        elements_with_class: r.elements_with_class,
        build_artifacts_identical: res.build_artifacts_identical,
        aria_snapshot_identical: res.aria_snapshot_identical,
        class_selector_survival: r.class_selector_survival,
        token_selector_survival: r.token_selector_survival,
        reassigned_tokens: r.reassigned_tokens.length,
        class_token_mappings: r.class_token_mappings.length,
        data_v_mappings: r.data_v_mappings.length,
      });
      // markdown section
      md.push(`## ${pr.mode}: ${pr.a} vs ${pr.b}`, '');
      md.push(`matched elements: ${r.elements.matched} (unmatched: ${r.elements.only_a.length + r.elements.only_b.length}, text changed: ${r.elements.text_changed})` + (res.build_artifacts_identical !== null ? ` · dist files byte-identical: **${res.build_artifacts_identical}**` : '') + ` · ariaSnapshot(body) identical: **${res.aria_snapshot_identical}**`, '');
      md.push('| scope | class token | elements w/ class change | id | data-v-* | other data-* | aria-* | other attrs |');
      md.push('|---|---|---|---|---|---|---|---|');
      md.push(`| nav region | ${cell(r.counts.class)} | ${r.elements_class_changed}/${r.elements_with_class} (${pct(r.element_class_change_rate)}) | ${cell(r.counts.id)} | ${cell(r.counts.data_v)} | ${cell(r.counts.data_other)} | ${cell(r.counts.aria)} | ${cell(r.counts.attr_other)} |`);
      for (const [c, cc] of Object.entries(r.by_component))
        md.push(`| ${c} | ${cell(cc.class)} | | ${cell(cc.id)} | ${cell(cc.data_v)} | ${cell(cc.data_other)} | ${cell(cc.aria)} | ${cell(cc.attr_other)} |`);
      md.push('');
      const sv = r.class_selector_survival;
      md.push(`class-selector survival (distinct B0 class lists used as \`.a.b\` selectors, evaluated inside the nav region): ${sv.selectors} selectors → same match set ${sv.same_match_set}, broken (0 matches) ${sv.broken}, different match set ${sv.changed_match_set} (of which only-wrong-elements ${sv.wrong_only})`, '');
      const tv = r.token_selector_survival;
      md.push(`single-token selector survival (\`.tok\` for each distinct B0 token): ${tv.selectors} → same ${tv.same_match_set}, broken ${tv.broken}, different ${tv.changed_match_set} (only-wrong-elements ${tv.wrong_only}${tv.wrong_only ? ': ' + tv.wrong_only_tokens.map((x) => '`' + x + '`').join(' ') : ''})`, '');
      if (r.reassigned_tokens.length) {
        md.push(`**tokens re-assigned to other elements** (${r.reassigned_tokens.length}): ` + r.reassigned_tokens.map((t) => `\`${t.token}\` (${t.was_on.length} el. → now on ${t.now_on.length} other el.)`).join(', '), '');
      }
      if (r.class_token_mappings.length) {
        md.push('class token changes (from → to, #elements, component):', '', '| from | to | elements | component |', '|---|---|---|---|');
        for (const m of r.class_token_mappings) md.push(`| \`${m.from}\` | \`${m.to}\` | ${m.elements} | ${m.components.join(',')} |`);
        md.push('');
      }
      if (r.data_v_mappings.length) {
        md.push('data-v-* changes:', '', '| from | to | elements | component |', '|---|---|---|---|');
        for (const m of r.data_v_mappings) md.push(`| \`${m.from}\` | \`${m.to}\` | ${m.elements} | ${m.components.join(',')} |`);
        md.push('');
      }
      const probeDiff = Object.keys(r.probes.a || {}).filter((k) => r.probes.a[k] !== r.probes.b[k]);
      md.push(`computed-style probes that differ: ${probeDiff.length ? probeDiff.map((k) => `\`${k}\` ${r.probes.a[k]} → ${r.probes.b[k]}`).join('; ') : 'none'}`, '');
    }
    fs.writeFileSync(path.join(OUT, `${v}.md`), md.join('\n') + '\n');
  }
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
  // summary markdown
  const s = ['# Experiment 01-build — summary of nav-region changes', '', 'Each cell: changed / total signals on B0 side (rate). `—` = signal family absent. B0p = B0\' (rebuild / dev-server restart with no source change).', '', '| variant | mode | comparison | dist identical | aria snapshot identical | class token | elem. class changed | class-list selectors same/broken/changed(wrong-only) | single-token selectors same/broken/changed(wrong-only) | id | data-v-* | other data-* | aria-* | other attrs |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
  for (const r of summary) {
    s.push(`| ${r.variant} | ${r.mode} | ${r.comparison} | ${r.build_artifacts_identical === null ? '' : r.build_artifacts_identical} | ${r.aria_snapshot_identical} | ${cell(r.counts.class)} | ${r.elements_class_changed}/${r.elements_with_class} | ${r.class_selector_survival.same_match_set}/${r.class_selector_survival.broken}/${r.class_selector_survival.changed_match_set}(${r.class_selector_survival.wrong_only}) of ${r.class_selector_survival.selectors} | ${r.token_selector_survival.same_match_set}/${r.token_selector_survival.broken}/${r.token_selector_survival.changed_match_set}(${r.token_selector_survival.wrong_only}) of ${r.token_selector_survival.selectors} | ${cell(r.counts.id)} | ${cell(r.counts.data_v)} | ${cell(r.counts.data_other)} | ${cell(r.counts.aria)} | ${cell(r.counts.attr_other)} |`);
  }
  fs.writeFileSync(path.join(OUT, 'summary.md'), s.join('\n') + '\n');
  console.log(s.join('\n'));
}

main();
