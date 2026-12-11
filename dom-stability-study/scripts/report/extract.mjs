#!/usr/bin/env node
// Element-level analyses for report.md (step 5). Reads raw/<site_id>/{analysis.json,run*/dom.json.gz,run*/ax.json.gz}
// and reuses the measurement library (scripts/measure/lib: same class/id classifiers, same skeleton function, same
// AX mapping) so every number has the same definitions as results/site_metrics.csv.
//
// Usage: node scripts/report/extract.mjs [--raw-dir raw] [--out results/report_tables/_extract]
//
// Outputs (CSV, one row per site × ...):
//   locators_run1.csv     site × scope(pg|sk): how many visible interactive elements of run1 have each kind of
//                         locator, and how many of those are unique on the page (strict-mode style uniqueness);
//                         plus standard vs fake buttons, accessible-name sources (CDP), names with private-use glyphs,
//                         elements with an id, links / links with href
//   locator_survival.csv  site × cmp(r1_r2|r1_r3) × scope × strategy: run1-unique locators re-evaluated on the other
//                         run: same / missing / wrong / ambiguous (+ unaligned run1 elements)
//   attr_changes.csv      site × cmp × scope(pgi|ski|sk) × attribute family: aligned pairs that carry the family on
//                         either side / pairs where it differs (value or presence); attr-level union / changed
//   id_changes_by_rule.csv site × cmp × scope × id rule (scripts/measure classifyId): pairs / changed
//   change_examples.csv   a few examples per site × cmp × family (values truncated to 60 chars)
//   useid_formats.csv     run1, per site: React useId strings found in id / class / id-referencing attributes, by format
//   id_transitions.csv    changed ids by kind (React useId SSR→client format switch, appear/disappear, other) + changed class tokens that embed a React useId
//   align_check.csv       our re-implemented alignment vs analysis.json (must be identical)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readJSON, readGzJSON, toCSV, ensureDir, exists } from '../measure/lib/util.mjs';
import { annotate, axMap } from '../measure/lib/metrics.mjs';
import { classCtx } from '../measure/lib/tech.mjs';
import { classifyId } from '../measure/lib/classify.mjs';

const require = createRequire(import.meta.url);
const { skeletonCore } = require('../measure/lib/skeleton.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const A = {}; { const a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) A[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; }
const RAW = path.resolve(ROOT, A['raw-dir'] || 'raw');
const OUT = ensureDir(path.resolve(ROOT, A.out || 'results/report_tables/_extract'));

const TESTID_ATTRS = ['data-testid', 'data-test', 'data-cy', 'data-qa'];
const NON_ROLES = new Set(['', 'generic', 'none', 'presentation', 'StaticText', 'InlineTextBox']);
const IDREF_ARIA = new Set(['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-details', 'aria-errormessage', 'aria-flowto']);
const STATE_ARIA = new Set(['aria-expanded', 'aria-selected', 'aria-pressed', 'aria-checked', 'aria-current', 'aria-hidden', 'aria-disabled', 'aria-busy', 'aria-invalid', 'aria-modal', 'aria-readonly', 'aria-required', 'aria-valuenow', 'aria-valuetext', 'aria-grabbed', 'aria-sort', 'aria-setsize', 'aria-posinset', 'aria-level']);
// accessible-name sources as reported by CDP (scripts/measure/lib/metrics.mjs interactiveStats namesrc_*); anything else -> other
const NAMESRC = ['contents', 'aria-label', 'aria-labelledby', 'label', 'placeholder', 'title', 'alt', 'value/implicit', 'other'];
const PUA = /[\uE000-\uF8FF]/; // Unicode private use area (icon-font glyphs)
const DATA_STATE = /^data-(.*-)?(state|active|selected|open|opened|focus|focused|focus-visible|hover|checked|expanded|highlighted|disabled|pressed|current|headlessui-state|visible|collapsed|status)$/;

// ---- attribute family of an attribute name (id handled separately) ----
// React useId formats (scripts/measure/README.md R5): server/hydration ids use `R`, client-only ids use `r`
const USEID_SRV = /(:R[0-9a-v]*(H[0-9a-v]+)?:|«R[0-9a-v]*(H[0-9a-v]+)?»|_R_[0-9a-v]*(H[0-9a-v]+)?_)/;
const USEID_CLI = /(:r[0-9a-v]+:|«r[0-9a-v]+»|_r_[0-9a-v]+_)/;
const USEID_ANY = /(:[rR][0-9a-v]*(H[0-9a-v]+)?:|«[rR][0-9a-v]*(H[0-9a-v]+)?»|_[rR]_[0-9a-v]*(H[0-9a-v]+)?_)/;
// the three useId formats wherever they occur inside a string (also embedded: `radix-_R_92q6l_`, `headlessui-menu-button-:R1sjm:`,
// `css-var-_r_0_`); boundaries as in scripts/measure/README.md R5 (colon / guillemet / underscore)
const USEID_FORMATS = [
  ['colon', /(^|[^\w:]|\b):(r[0-9a-v]+|R[0-9a-v]*(H[0-9a-v]+)?):(?![A-Za-z0-9:])/],   // React 18.x – 19.0
  ['guillemet', /«(r[0-9a-v]+|R[0-9a-v]*(H[0-9a-v]+)?)»/],                               // React 19.1
  ['underscore', /(^|[-:«])_(r_[0-9a-v]+|R_[0-9a-v]*(H[0-9a-v]+)?)_($|[-:»_])/],          // React 19.2+
];
// how a changed id changed: appear/disappear, React useId server(R)->client(r) format switch, client counter shift, or other (random prefix etc.)
function idTransition(a, b) {
  if (!a || !b) return 'appear-or-disappear';
  if (USEID_SRV.test(a) && USEID_CLI.test(b)) return 'react-useid-ssr-to-client';
  if (USEID_CLI.test(a) && USEID_SRV.test(b)) return 'react-useid-client-to-ssr';
  if (USEID_ANY.test(a) && USEID_ANY.test(b)) return a.match(USEID_ANY)[0] === b.match(USEID_ANY)[0] ? 'random-prefix-useid-unchanged' : 'react-useid-counter-shift';
  return 'other';
}

function family(name) {
  if (name === 'aria-label') return 'aria-label';
  if (IDREF_ARIA.has(name)) return 'aria-idref';
  if (STATE_ARIA.has(name)) return 'aria-state';
  if (name.startsWith('aria-')) return 'aria-other';
  if (name === 'role') return 'role';
  if (TESTID_ATTRS.includes(name)) return 'data-testid';
  if (/^data-(test|qa|cy|e2e|automation|testing)/i.test(name)) return 'data-testid-ext';
  if (name.startsWith('data-v-')) return 'data-v';
  if (DATA_STATE.test(name)) return 'data-state-like';
  if (name.startsWith('data-')) return 'data-other';
  if (name === 'href') return 'href';
  if (name === 'for') return 'for(idref)';
  if (name === 'title' || name === 'name' || name === 'placeholder' || name === 'alt' || name === 'type') return name;
  return 'other-attr';
}

// ---- alignment: identical to scripts/measure/lib/metrics.mjs keyOf/keyed (TEXT_KEY_MAX = 60) ----
const TEXT_KEY_MAX = 60;
const keyOf = r => r.t + '|' + (r.x || '').slice(0, TEXT_KEY_MAX) + '|' + (r.h || '');
function align(recsA, idxA, recsB, idxB) {
  const keyed = (recs, idxs) => { const base = new Map(); for (const i of idxs) { const k = keyOf(recs[i]); if (!base.has(k)) base.set(k, []); base.get(k).push(i); } const out = new Map(); for (const [k, l] of base) l.forEach((i, n) => out.set(k + '#' + n, i)); return out; };
  const ka = keyed(recsA, idxA), kb = keyed(recsB, idxB);
  const pairs = new Map();
  for (const [k, ia] of ka) { const ib = kb.get(k); if (ib !== undefined) pairs.set(ia, ib); }
  return pairs; // run A index -> run B index
}

function loadRun(dir) {
  const f = path.join(dir, 'dom.json.gz');
  if (!exists(f)) return null;
  const meta = readJSON(path.join(dir, 'meta.json'), {});
  if (meta.ok !== true) return null;
  return { dom: readGzJSON(f), ax: readGzJSON(path.join(dir, 'ax.json.gz'), null), meta };
}

// ---- per-run indexes for locator evaluation ----
function attrs(r) { const o = {}; if (r.a) for (const k in r.a) if (!k.startsWith('__')) o[k] = r.a[k]; return o; }
function testidKey(r) { const a = r.a || {}; for (const k of TESTID_ATTRS) if (k in a) return k + '=' + a[k]; return null; }
function structPaths(recs) {
  const kids = recs.map(() => []);
  recs.forEach((r, i) => { if (r.p >= 0) kids[r.p].push(i); });
  const p = new Array(recs.length);
  recs.forEach((r, i) => { if (r.p < 0) p[i] = r.t; });
  for (let i = 0; i < recs.length; i++) { const r = recs[i]; if (r.p < 0) continue; p[i] = p[r.p] + '>' + r.t + ':' + (kids[r.p].indexOf(i) + 1) + (r.sd > 0 ? '@s' : ''); }
  return p;
}
function buildRun(R, ctx) {
  const recs = R.dom.recs;
  annotate(recs, ctx);
  const sk = skeletonCore(recs, R.dom.docW, R.dom.docH);
  const axBy = axMap(R.ax);
  const all = recs.map((_, i) => i);
  const pgi = all.filter(i => recs[i].it && recs[i].v);
  const skAll = all.filter(i => sk.sk[i] >= 0);
  const ski = skAll.filter(i => recs[i].it && recs[i].v);
  const paths = structPaths(recs);
  const tokIdx = new Map(); // class token -> Set(rec idx)
  recs.forEach((r, i) => { if (r.c) for (const t of new Set(r.c.split(' '))) { if (!tokIdx.has(t)) tokIdx.set(t, []); tokIdx.get(t).push(i); } });
  const multi = keyFn => { const m = new Map(); return { add(k, i) { if (k === null || k === undefined || k === '') return; if (!m.has(k)) m.set(k, []); m.get(k).push(i); }, get: k => m.get(k) || [] }; };
  const ix = { role_name: multi(), testid: multi(), id: multi(), text: multi(), href: multi(), path: multi() };
  for (const i of all) {
    const r = recs[i];
    if (r.id) ix.id.add(r.id, i);
    ix.testid.add(testidKey(r), i);
    if (r.a && typeof r.a.href === 'string') ix.href.add(r.a.href, i);
    ix.path.add(paths[i], i);
  }
  for (const i of pgi) {
    const ax = axBy && axBy.get(i);
    if (ax && !ax.ign && !NON_ROLES.has(ax.role) && ax.name && ax.name.trim()) ix.role_name.add(ax.role + '\u0000' + ax.name, i);
    if (recs[i].x) ix.text.add(recs[i].x, i);
  }
  return { R, recs, sk, axBy, pgi, ski, skAll, paths, tokIdx, ix };
}
function classMatches(B, tokens) {
  if (!tokens.length) return [];
  const lists = tokens.map(t => B.tokIdx.get(t) || []).sort((a, b) => a.length - b.length);
  if (!lists[0].length) return [];
  let cur = lists[0];
  for (let k = 1; k < lists.length && cur.length; k++) { const s = new Set(lists[k]); cur = cur.filter(i => s.has(i)); }
  return cur;
}
// locator key of element i in run X for each strategy (null = strategy not applicable)
// class_all = all tokens of the element; class_all_hash / class_all_nohash = the same selector, split by whether the element
// carries at least one hash token; class_nonhash = the element's tokens minus hash tokens; class_library = only its
// library-prefix tokens (scripts/measure R2/R2b)
const STRATS = ['role_name', 'testid', 'id_semantic', 'id_auto', 'class_nonhash', 'class_library', 'class_all', 'class_all_hash', 'class_all_nohash', 'text', 'href', 'path'];
const hasHash = r => !!r.c && r._cls.some(c => c[0] === 'hash');
function locKey(X, i, s) {
  const r = X.recs[i];
  switch (s) {
    case 'role_name': { const ax = X.axBy && X.axBy.get(i); return ax && !ax.ign && !NON_ROLES.has(ax.role) && ax.name && ax.name.trim() ? ax.role + '\u0000' + ax.name : null; }
    case 'testid': return testidKey(r);
    case 'id_semantic': return r.id && r._id[0] !== 'auto' ? r.id : null;
    case 'id_auto': return r.id && r._id[0] === 'auto' ? r.id : null;
    case 'class_nonhash': { if (!r.c) return null; const t = r.c.split(' ').filter((_, k) => r._cls[k][0] !== 'hash'); return t.length ? [...new Set(t)] : null; }
    case 'class_library': { if (!r.c) return null; const t = r.c.split(' ').filter((_, k) => r._cls[k][0] === 'library'); return t.length ? [...new Set(t)] : null; }
    case 'class_all': return r.c ? [...new Set(r.c.split(' '))] : null;
    case 'class_all_hash': return r.c && hasHash(r) ? [...new Set(r.c.split(' '))] : null;
    case 'class_all_nohash': return r.c && !hasHash(r) ? [...new Set(r.c.split(' '))] : null;
    case 'text': return r.x || null;
    case 'href': return r.a && typeof r.a.href === 'string' && r.a.href !== '' ? r.a.href : null;
    case 'path': return X.paths[i];
  }
}
function resolve(X, s, key) {
  if (key === null) return [];
  switch (s) {
    case 'role_name': return X.ix.role_name.get(key);
    case 'testid': return X.ix.testid.get(key);
    case 'id_semantic': case 'id_auto': return X.ix.id.get(key);
    case 'class_nonhash': case 'class_library': case 'class_all': case 'class_all_hash': case 'class_all_nohash': return classMatches(X, key);
    case 'text': return X.ix.text.get(key);
    case 'href': return X.ix.href.get(key);
    case 'path': return X.ix.path.get(key);
  }
}

// ---- main loop ----
const rowsLoc = [], rowsSurv = [], rowsAttr = [], rowsIdRule = [], rowsEx = [], rowsCheck = [], rowsIdTr = [], rowsUseId = [];
const sites = fs.readdirSync(RAW).filter(d => !d.startsWith('_') && exists(path.join(RAW, d, 'analysis.json'))).sort();
const trunc = v => { if (v === undefined || v === null) return ''; v = String(v); return v.length > 60 ? v.slice(0, 57) + '...' : v; };

for (const site of sites) {
  const dir = path.join(RAW, site);
  const an = readJSON(path.join(dir, 'analysis.json'));
  if (!an.tech || !an.runs || !an.runs.run1) continue;
  const ctx = classCtx(an.tech);
  const runs = {};
  for (const rn of ['run1', 'run2', 'run3']) {
    if (rn === 'run3' && (!an.runs.run3 || an.runs.run3.excluded)) continue;
    const R = loadRun(path.join(dir, rn));
    if (R) runs[rn] = buildRun(R, ctx);
  }
  const X1 = runs.run1;
  if (!X1) continue;
  const group = an.group;

  // ---- locatability on run1 ----
  for (const [scope, idxs] of [['pg', X1.pgi], ['sk', X1.ski]]) {
    const o = { site_id: site, group, scope, visible: idxs.length, standard: 0, ax_known: 0, named: 0, named_pua: 0, fake: 0, fake_generic: 0, btnlink: 0, btnlink_nameless: 0, testid_ext_any: 0, with_id: 0, links: 0, links_href: 0 };
    for (const k of NAMESRC) o['namesrc_' + k] = 0;
    for (const s of STRATS) { o[s + '_any'] = 0; o[s + '_unique'] = 0; }
    o.semantic_unique_any = 0; // role+name OR testid OR semantic id unique
    o.no_unique_semantic_but_class_or_path = 0; // = no role+name / testid / semantic-id unique (everything else)
    o.no_semantic_but_text_or_href = 0;        //   of which: unique text or unique a[href]
    o.only_class_or_path = 0;                   //   of which: none of the above, only class combination or structural path
    // the same counters restricted to standard interactive elements (fake buttons left out of numerator and denominator)
    for (const k of ['std_ax_known', 'std_named', 'std_role_name_unique', 'std_semantic_unique_any', 'std_no_unique_semantic', 'std_only_class_or_path']) o[k] = 0;
    for (const i of idxs) {
      const r = X1.recs[i];
      const ax = X1.axBy && X1.axBy.get(i);
      if (ax) {
        o.ax_known++;
        if (ax.name && ax.name.trim()) { o.named++; o['namesrc_' + (NAMESRC.includes(ax.src) ? ax.src : 'other')]++; if (PUA.test(ax.name)) o.named_pua++; }
        if (ax.role === 'button' || ax.role === 'link') { o.btnlink++; if (!ax.name || !ax.name.trim()) o.btnlink_nameless++; }
      }
      // same definitions as scripts/measure/lib/metrics.mjs interactiveStats (id_ratio, link_href_ratio)
      if (r.it !== 'f') o.standard++;
      if (r.id) o.with_id++;
      if (r.t === 'a' || (ax && ax.role === 'link') || ((r.a || {}).role || '') === 'link') { o.links++; if ('href' in (r.a || {})) o.links_href++; }
      if (r.it === 'f') { o.fake++; if (!ax || !ax.role || ax.role === 'generic' || ax.role === 'none' || ax.role === 'presentation' || ax.ign) o.fake_generic += ax ? 1 : 0; }
      if (Object.keys(r.a || {}).some(k => /^data-(test|qa|cy|e2e|automation|testing)/i.test(k))) o.testid_ext_any++;
      const uniq = {};
      for (const s of STRATS) {
        const k = locKey(X1, i, s);
        if (k === null) continue;
        o[s + '_any']++;
        const m = resolve(X1, s, k);
        if (m.length === 1 && m[0] === i) { o[s + '_unique']++; uniq[s] = 1; }
      }
      if (uniq.role_name || uniq.testid || uniq.id_semantic) o.semantic_unique_any++;
      else if (uniq.class_nonhash || uniq.class_all || uniq.path || uniq.text || uniq.href) {
        o.no_unique_semantic_but_class_or_path++;
        if (uniq.text || uniq.href) o.no_semantic_but_text_or_href++; else o.only_class_or_path++;
      }
      if (r.it !== 'f') {
        if (ax) { o.std_ax_known++; if (ax.name && ax.name.trim()) o.std_named++; }
        if (uniq.role_name) o.std_role_name_unique++;
        if (uniq.role_name || uniq.testid || uniq.id_semantic) o.std_semantic_unique_any++;
        else if (uniq.class_nonhash || uniq.class_all || uniq.path || uniq.text || uniq.href) {
          o.std_no_unique_semantic++;
          if (!(uniq.text || uniq.href)) o.std_only_class_or_path++;
        }
      }
    }
    rowsLoc.push(o);
  }

  // ---- React useId strings anywhere in run1 (whole page, visible or not): id, class tokens, id-referencing attributes ----
  {
    const u = { site_id: site, group, colon: 0, guillemet: 0, underscore: 0, in_id: 0, in_class: 0, in_idref: 0, examples: [] };
    const scan = (v, where) => {
      if (!v || typeof v !== 'string') return;
      let hit = false;
      for (const [fmt, re] of USEID_FORMATS) if (re.test(v)) { u[fmt]++; hit = true; }
      if (hit) { u['in_' + where]++; if (u.examples.length < 3 && !u.examples.includes(v)) u.examples.push(v.length > 50 ? v.slice(0, 47) + '...' : v); }
    };
    for (const r of X1.recs) {
      scan(r.id, 'id');
      if (r.c) for (const t of new Set(r.c.split(' '))) scan(t, 'class');
      const a = r.a || {};
      for (const k of Object.keys(a)) if (IDREF_ARIA.has(k) || k === 'for') scan(a[k], 'idref');
    }
    u.examples = u.examples.join(' ');
    rowsUseId.push(u);
  }

  // ---- run comparisons ----
  for (const [cmp, rb] of [['r1_r2', 'run2'], ['r1_r3', 'run3']]) {
    const X2 = runs[rb];
    if (!X2) continue;
    const scopes = { pgi: [X1.pgi, X2.pgi], ski: [X1.ski, X2.ski], sk: [X1.skAll, X2.skAll] };
    for (const [scope, [ia, ib]] of Object.entries(scopes)) {
      const pairs = align(X1.recs, ia, X2.recs, ib);
      // alignment check against analysis.json
      const stName = { pgi: 'page_inter', ski: 'skel_inter', sk: 'skel_all' }[scope];
      const ref = an.stability && an.stability[cmp] && an.stability[cmp][stName];
      rowsCheck.push({ site_id: site, cmp, scope, matched: pairs.size, matched_analysis: ref ? ref.matched : '', n_a: ia.length, n_a_analysis: ref ? ref.n_a : '', ok: ref ? (ref.matched === pairs.size && ref.n_a === ia.length ? 1 : 0) : '' });

      // attribute families + id rules + class token categories
      const fam = {}; const idRule = {}; const idTr = {}; const clsUseId = {};
      const F = k => (fam[k] = fam[k] || { pairs: 0, changed: 0, attr_union: 0, attr_changed: 0, ex: [] });
      for (const [i, j] of pairs) {
        const ra = X1.recs[i], rb2 = X2.recs[j];
        // id
        if (ra.id || rb2.id) {
          const [cat, rule] = (ra._id || rb2._id);
          const f = F('id:' + cat); f.pairs++; f.attr_union++;
          const ch = (ra.id || '') !== (rb2.id || '');
          if (ch) { f.changed++; f.attr_changed++; if (f.ex.length < 3) f.ex.push(['id', ra.id, rb2.id]); }
          const R2 = (idRule[rule] = idRule[rule] || { cat, pairs: 0, changed: 0 }); R2.pairs++; if (ch) R2.changed++;
          if (ch) { const k = idTransition(ra.id || '', rb2.id || ''); const key = cat + '|' + k; idTr[key] = (idTr[key] || 0) + 1; }
        }
        // class tokens by category
        if (ra.c || rb2.c) {
          const ta = new Map((ra.c ? ra.c.split(' ') : []).map((t, n) => [t, ra._cls[n][0]]));
          const tb = new Map((rb2.c ? rb2.c.split(' ') : []).map((t, n) => [t, rb2._cls[n][0]]));
          const u = new Set([...ta.keys(), ...tb.keys()]);
          const perCat = {};
          for (const t of u) { const c = ta.get(t) || tb.get(t); const pc = (perCat[c] = perCat[c] || [0, 0]); pc[0]++; if (!(ta.has(t) && tb.has(t))) { pc[1]++; if (USEID_ANY.test(t)) clsUseId[c] = (clsUseId[c] || 0) + 1; } }
          for (const [c, [un, chg]] of Object.entries(perCat)) { const f = F('class:' + c); f.pairs++; f.attr_union += un; f.attr_changed += chg; if (chg) { f.changed++; if (f.ex.length < 3) f.ex.push(['class', ra.c, rb2.c]); } }
        }
        // other attributes
        const aa = attrs(ra), ab = attrs(rb2);
        const names = new Set([...Object.keys(aa), ...Object.keys(ab)]);
        const byFam = {};
        for (const n of names) { const fm = family(n); (byFam[fm] = byFam[fm] || []).push(n); }
        for (const [fm, ns] of Object.entries(byFam)) {
          const f = F(fm); f.pairs++; f.attr_union += ns.length;
          let chg = 0, exn = null;
          for (const n of ns) if (aa[n] !== ab[n]) { chg++; exn = exn || n; }
          f.attr_changed += chg;
          if (chg) { f.changed++; if (f.ex.length < 3) f.ex.push([exn, aa[exn], ab[exn]]); }
        }
        // accessible name (both sides interactive with AX), same definition as name_change_rate
        if (ra.it && rb2.it) {
          const na = X1.axBy && X1.axBy.get(i), nb = X2.axBy && X2.axBy.get(j);
          if (na && nb) { const f = F('ax-name'); f.pairs++; f.attr_union++; if ((na.name || '') !== (nb.name || '')) { f.changed++; f.attr_changed++; if (f.ex.length < 3) f.ex.push(['name', na.name, nb.name]); } }
          if (na && nb) { const f = F('ax-role'); f.pairs++; f.attr_union++; if ((na.role || '') !== (nb.role || '')) { f.changed++; f.attr_changed++; if (f.ex.length < 3) f.ex.push(['role', na.role, nb.role]); } }
        }
      }
      for (const [k, f] of Object.entries(fam)) {
        rowsAttr.push({ site_id: site, group, cmp, scope, family: k, n_a: ia.length, matched: pairs.size, pairs: f.pairs, changed: f.changed, attr_union: f.attr_union, attr_changed: f.attr_changed });
        for (const e of f.ex) rowsEx.push({ site_id: site, cmp, scope, family: k, attr: e[0], run1: trunc(e[1]), other: trunc(e[2]) });
      }
      for (const [rule, v] of Object.entries(idRule)) rowsIdRule.push({ site_id: site, group, cmp, scope, id_cat: v.cat, id_rule: rule, pairs: v.pairs, changed: v.changed });
      for (const [key, n] of Object.entries(idTr)) { const [cat, kind] = key.split('|'); rowsIdTr.push({ site_id: site, group, cmp, scope, what: 'id:' + cat, kind, changed: n }); }
      for (const [c, n] of Object.entries(clsUseId)) rowsIdTr.push({ site_id: site, group, cmp, scope, what: 'class-token:' + c, kind: 'contains-react-useid', changed: n });

      // locator survival (only for interactive scopes)
      if (scope === 'pgi' || scope === 'ski') {
        for (const s of STRATS) {
          const o = { site_id: site, group, cmp, scope, strategy: s, run1_unique: 0, unaligned: 0, valid: 0, same: 0, missing: 0, wrong: 0, ambiguous: 0 };
          for (const i of ia) {
            const k = locKey(X1, i, s);
            if (k === null) continue;
            const m1 = resolve(X1, s, k);
            if (!(m1.length === 1 && m1[0] === i)) continue;
            o.run1_unique++;
            const j = pairs.get(i);
            if (j === undefined) { o.unaligned++; continue; }
            o.valid++;
            const m2 = resolve(X2, s, k);
            if (m2.length === 0) o.missing++;
            else if (m2.length > 1) o.ambiguous++;
            else if (m2[0] === j) o.same++;
            else o.wrong++;
          }
          rowsSurv.push(o);
        }
      }
    }
  }
  process.stdout.write('.');
}
process.stdout.write('\n');
const W = (f, rows) => { fs.writeFileSync(path.join(OUT, f), toCSV(rows)); console.log(`${f}: ${rows.length} rows`); };
W('locators_run1.csv', rowsLoc);
W('locator_survival.csv', rowsSurv);
W('attr_changes.csv', rowsAttr);
W('id_changes_by_rule.csv', rowsIdRule);
W('change_examples.csv', rowsEx);
W('id_transitions.csv', rowsIdTr);
W('useid_formats.csv', rowsUseId);
W('align_check.csv', rowsCheck);
const bad = rowsCheck.filter(r => r.ok === 0);
console.log(bad.length ? `ALIGNMENT MISMATCH vs analysis.json: ${bad.length} rows (see align_check.csv)` : 'alignment check: identical to analysis.json for all rows');
