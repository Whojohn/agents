// Per-run metrics (class / id / interactive) and run-to-run stability.
import { scGenerated, elementSig, classifyToken, classifyId } from './classify.mjs';
import { ratio, hashStr } from './util.mjs';

export const CATS = ['hash', 'library', 'atomic', 'semantic'];
const TESTID_ATTRS = ['data-testid', 'data-test', 'data-cy', 'data-qa'];
const INTERACTIVE_AX_ROLES = new Set(['link', 'button', 'textbox', 'checkbox', 'radio', 'combobox', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'switch', 'searchbox', 'option', 'slider', 'spinbutton', 'treeitem', 'listbox']);

// ---------------------------------------------------------------------------
// per element annotation
// ---------------------------------------------------------------------------
export function annotate(recs, ctx) {
  const cache = new Map();
  for (const r of recs) {
    if (r.c) {
      const toks = r.c.split(' ');
      const sig = elementSig(toks, r.t);   // element context (Element is-*, Nebular host, Prism token span)
      r._cls = toks.map(t => {
        const key = t + '\u0000' + sig + (scGenerated(t, toks) ? 'sc' : '');
        let c = cache.get(key);
        if (!c) { c = classifyToken(t, ctx, toks, r.t); cache.set(key, c); }
        return c;
      });
    }
    if (r.id) r._id = classifyId(r.id, ctx);
  }
}

function classStats(recs, idxs) {
  const inst = { hash: 0, library: 0, atomic: 0, semantic: 0 };
  const uniq = { hash: new Set(), library: new Set(), atomic: new Set(), semantic: new Set() };
  const sub = {};
  let elems = 0, elemsWithClass = 0;
  for (const i of idxs) {
    const r = recs[i]; elems++;
    if (!r.c) continue;
    elemsWithClass++;
    const toks = r.c.split(' ');
    toks.forEach((t, k) => {
      const [cat, rule] = r._cls[k];
      inst[cat]++; uniq[cat].add(t);
      const sk = cat + ':' + rule; sub[sk] = (sub[sk] || 0) + 1;
    });
  }
  const ti = CATS.reduce((a, c) => a + inst[c], 0);
  const tu = CATS.reduce((a, c) => a + uniq[c].size, 0);
  const o = { elements: elems, elements_with_class: elemsWithClass, tokens_inst: ti, tokens_uniq: tu };
  for (const c of CATS) {
    o[`${c}_inst`] = inst[c]; o[`${c}_inst_ratio`] = ratio(inst[c], ti);
    o[`${c}_uniq`] = uniq[c].size; o[`${c}_uniq_ratio`] = ratio(uniq[c].size, tu);
  }
  o.subrules = Object.fromEntries(Object.entries(sub).sort((a, b) => b[1] - a[1]).slice(0, 40));
  return o;
}

function idStats(recs, idxs) {
  let withId = 0, auto = 0; const sub = {};
  for (const i of idxs) {
    const r = recs[i];
    if (!r.id) continue;
    withId++;
    const [cat, rule] = r._id;
    if (cat === 'auto') auto++;
    sub[cat + ':' + rule] = (sub[cat + ':' + rule] || 0) + 1;
  }
  return { elements_with_id: withId, auto, semantic: withId - auto, auto_ratio: ratio(auto, withId), semantic_ratio: ratio(withId - auto, withId), subrules: sub };
}

function interactiveStats(recs, idxs, axBy) {
  let n = 0, invisible = 0, fake = 0, std = 0;
  let testid = 0, testidExt = 0, named = 0, axKnown = 0, btnLink = 0, btnLinkNameless = 0, fakeGeneric = 0;
  let axIgnored = 0; const ignReasons = {};
  let withId = 0, withNonAutoId = 0, nonHashClass = 0, semanticClass = 0, links = 0, linksHref = 0, inShadow = 0, anyClass = 0;
  const src = {};
  for (const i of idxs) {
    const r = recs[i];
    if (!r.it) continue;
    if (!r.v) { invisible++; continue; }
    n++;
    if (r.it === 'f') fake++; else std++;
    if (r.sd > 0) inShadow++;
    const a = r.a || {};
    if (TESTID_ATTRS.some(k => k in a)) testid++;
    if (Object.keys(a).some(k => /^data-(test|qa|cy|e2e|automation|testing)/i.test(k))) testidExt++;
    const ax = axBy ? axBy.get(i) : undefined;
    const role = ax ? ax.role : null;
    if (ax) {
      axKnown++;
      if (ax.ign) { axIgnored++; for (const x of (ax.ir || 'unknown').split(',')) ignReasons[x] = (ignReasons[x] || 0) + 1; }
      if (ax.name && ax.name.trim()) { named++; src[ax.src] = (src[ax.src] || 0) + 1; }
      if (role === 'button' || role === 'link') { btnLink++; if (!ax.name || !ax.name.trim()) btnLinkNameless++; }
      if (r.it === 'f' && (!role || role === 'generic' || role === 'none' || role === 'presentation' || ax.ign)) fakeGeneric++;
    }
    if (r.id) { withId++; if (r._id[0] !== 'auto') withNonAutoId++; }
    if (r.c) { anyClass++; if (r._cls.some(c => c[0] !== 'hash')) nonHashClass++; if (r._cls.some(c => c[0] === 'semantic')) semanticClass++; }
    if (r.t === 'a' || role === 'link' || (a.role || '') === 'link') { links++; if ('href' in a) linksHref++; }
  }
  const o = {
    visible: n, invisible, standard: std, fake_buttons: fake, ax_known: axKnown, ax_ignored: axIgnored, ax_ignored_reasons: ignReasons,
    fake_ratio: ratio(fake, n),
    testid_ratio: ratio(testid, n), testid_ext_ratio: ratio(testidExt, n),
    named_ratio: ratio(named, axKnown),
    btnlink: btnLink, btnlink_nameless: btnLinkNameless, btnlink_nameless_ratio: ratio(btnLinkNameless, btnLink),
    nameless_btnlink_of_interactive: ratio(btnLinkNameless, axKnown),
    fake_generic: fakeGeneric, fake_generic_ratio: ratio(fakeGeneric, n),
    id_ratio: ratio(withId, n), nonauto_id_ratio: ratio(withNonAutoId, n),
    nonhash_class_ratio: ratio(nonHashClass, n), semantic_class_ratio: ratio(semanticClass, n), any_class_ratio: ratio(anyClass, n),
    links, link_href_ratio: ratio(linksHref, links),
    shadow_ratio: ratio(inShadow, n),
  };
  for (const k of ['aria-label', 'aria-labelledby', 'contents', 'title', 'alt', 'label', 'placeholder', 'value/implicit']) o['namesrc_' + k] = ratio(src[k] || 0, named);
  o.namesrc_other = ratio(Object.entries(src).filter(([k]) => !['aria-label', 'aria-labelledby', 'contents', 'title', 'alt', 'label', 'placeholder', 'value/implicit'].includes(k)).reduce((s, [, v]) => s + v, 0), named);
  o.namesrc_raw = src;
  return o;
}

export function axMap(ax) {
  if (!ax || !ax.nodes) return null;
  const m = new Map();
  ax.inter.forEach((idx, k) => { if (ax.nodes[k]) m.set(idx, ax.nodes[k]); });
  return m;
}

export function runMetrics(dom, ax, sk) {
  const recs = dom.recs;
  const all = recs.map((_, i) => i);
  const skel = all.filter(i => sk.sk[i] >= 0);
  const axBy = axMap(ax);
  const page = { cls: classStats(recs, all), id: idStats(recs, all), inter: interactiveStats(recs, all, axBy) };
  const skm = { cls: classStats(recs, skel), id: idStats(recs, skel), inter: interactiveStats(recs, skel, axBy) };
  return { page, skel: skm, ax_method: axBy ? 'cdp' : 'none' };
}

// ARIA-snapshot fallback for accessibility numbers (used only when CDP failed)
export function ariaFallback(ariaText) {
  if (!ariaText) return null;
  let bl = 0, blNameless = 0;
  for (const line of ariaText.split('\n')) {
    const m = line.match(/^\s*- (link|button)(?: "((?:[^"\\]|\\.)*)")?/);
    if (!m) continue;
    bl++; if (!m[2]) blNameless++;
  }
  return { btnlink: bl, btnlink_nameless: blNameless, btnlink_nameless_ratio: ratio(blNameless, bl) };
}

// ---------------------------------------------------------------------------
// stability: align elements of two runs by (tag + text + href)
// ---------------------------------------------------------------------------
const TEXT_KEY_MAX = 60;
function keyOf(r) { return r.t + '|' + (r.x || '').slice(0, TEXT_KEY_MAX) + '|' + (r.h || ''); }
function keyed(recs, idxs) {
  const base = new Map();
  for (const i of idxs) { const k = keyOf(recs[i]); if (!base.has(k)) base.set(k, []); base.get(k).push(i); }
  const out = new Map(); const dup = new Set();
  for (const [k, list] of base) list.forEach((i, n) => { out.set(k + '#' + n, i); if (list.length > 1) dup.add(k + '#' + n); });
  return { map: out, dup };
}
function attrSubset(r, pred) {
  const o = {};
  if (r.a) for (const k in r.a) if (pred(k)) o[k] = r.a[k];
  return o;
}
function diffObj(a, b) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  let changed = 0; for (const k of keys) if (a[k] !== b[k]) changed++;
  return { union: keys.size, changed };
}

export function compareRuns(A, B, idxA, idxB, axA, axB) {
  const ka = keyed(A.recs, idxA), kb = keyed(B.recs, idxB);
  let matched = 0, ambiguous = 0;
  const c = {
    id_pairs_any: 0, id_changed: 0,
    cls_pairs_any: 0, cls_elem_changed: 0, cls_tok_union: 0, cls_tok_changed: 0,
    aria_pairs_any: 0, aria_elem_changed: 0, aria_attr_union: 0, aria_attr_changed: 0,
    data_pairs_any: 0, data_elem_changed: 0, data_attr_union: 0, data_attr_changed: 0,
    datav_pairs_any: 0, datav_elem_changed: 0,
    name_pairs: 0, name_changed: 0,
    inter_pairs: 0,
  };
  const catU = { hash: 0, library: 0, atomic: 0, semantic: 0 }, catC = { hash: 0, library: 0, atomic: 0, semantic: 0 };
  const idCatU = { auto: 0, semantic: 0 }, idCatC = { auto: 0, semantic: 0 };
  const examples = [];
  for (const [k, ia] of ka.map) {
    const ib = kb.map.get(k);
    if (ib === undefined) continue;
    matched++;
    if (ka.dup.has(k) || kb.dup.has(k)) ambiguous++;
    const ra = A.recs[ia], rb = B.recs[ib];
    // id
    if (ra.id || rb.id) {
      c.id_pairs_any++;
      const cat = (ra._id || rb._id)[0];
      idCatU[cat]++;
      if ((ra.id || '') !== (rb.id || '')) { c.id_changed++; idCatC[cat]++; if (examples.length < 15) examples.push({ k, what: 'id', a: ra.id, b: rb.id }); }
    }
    // class tokens
    if (ra.c || rb.c) {
      c.cls_pairs_any++;
      const ta = new Map((ra.c ? ra.c.split(' ') : []).map((t, n) => [t, ra._cls[n][0]]));
      const tb = new Map((rb.c ? rb.c.split(' ') : []).map((t, n) => [t, rb._cls[n][0]]));
      const u = new Set([...ta.keys(), ...tb.keys()]);
      let ch = 0;
      for (const t of u) {
        const cat = ta.get(t) || tb.get(t);
        catU[cat]++;
        if (!(ta.has(t) && tb.has(t))) { ch++; catC[cat]++; }
      }
      c.cls_tok_union += u.size; c.cls_tok_changed += ch;
      if (ch) { c.cls_elem_changed++; if (examples.length < 15) examples.push({ k, what: 'class', a: ra.c, b: rb.c }); }
    }
    // aria-*
    const aa = attrSubset(ra, n => n.startsWith('aria-')), ab = attrSubset(rb, n => n.startsWith('aria-'));
    if (Object.keys(aa).length || Object.keys(ab).length) {
      c.aria_pairs_any++;
      const d = diffObj(aa, ab); c.aria_attr_union += d.union; c.aria_attr_changed += d.changed;
      if (d.changed) { c.aria_elem_changed++; if (examples.length < 15) examples.push({ k, what: 'aria', a: aa, b: ab }); }
    }
    // data-* (data-v-* hashes reported separately as well)
    const da = attrSubset(ra, n => n.startsWith('data-')), db = attrSubset(rb, n => n.startsWith('data-'));
    if (Object.keys(da).length || Object.keys(db).length) {
      c.data_pairs_any++;
      const d = diffObj(da, db); c.data_attr_union += d.union; c.data_attr_changed += d.changed;
      if (d.changed) c.data_elem_changed++;
    }
    const va = Object.keys(da).filter(n => n.startsWith('data-v-')).sort().join(' '), vb = Object.keys(db).filter(n => n.startsWith('data-v-')).sort().join(' ');
    if (va || vb) { c.datav_pairs_any++; if (va !== vb) c.datav_elem_changed++; }
    // accessible name (interactive elements present in AX on both sides)
    if (ra.it && rb.it) {
      c.inter_pairs++;
      const na = axA && axA.get(ia), nb = axB && axB.get(ib);
      if (na && nb) { c.name_pairs++; if ((na.name || '') !== (nb.name || '')) c.name_changed++; }
    }
  }
  const nA = idxA.length, nB = idxB.length;
  const o = {
    n_a: nA, n_b: nB, matched, align_ratio: ratio(matched, nA), align_ratio_b: ratio(matched, nB), ambiguous_ratio: ratio(ambiguous, matched),
    id_change_rate: ratio(c.id_changed, c.id_pairs_any), id_pairs: c.id_pairs_any,
    class_elem_change_rate: ratio(c.cls_elem_changed, c.cls_pairs_any), class_token_change_rate: ratio(c.cls_tok_changed, c.cls_tok_union), class_pairs: c.cls_pairs_any,
    aria_elem_change_rate: ratio(c.aria_elem_changed, c.aria_pairs_any), aria_attr_change_rate: ratio(c.aria_attr_changed, c.aria_attr_union), aria_pairs: c.aria_pairs_any,
    data_elem_change_rate: ratio(c.data_elem_changed, c.data_pairs_any), data_attr_change_rate: ratio(c.data_attr_changed, c.data_attr_union), data_pairs: c.data_pairs_any,
    datav_elem_change_rate: ratio(c.datav_elem_changed, c.datav_pairs_any), datav_pairs: c.datav_pairs_any,
    name_change_rate: ratio(c.name_changed, c.name_pairs), name_pairs: c.name_pairs,
  };
  for (const k of Object.keys(catU)) { o[`class_${k}_token_change_rate`] = ratio(catC[k], catU[k]); o[`class_${k}_token_pairs`] = catU[k]; }
  for (const k of Object.keys(idCatU)) { o[`id_${k}_change_rate`] = ratio(idCatC[k], idCatU[k]); o[`id_${k}_pairs`] = idCatU[k]; }
  o.examples = examples;
  return o;
}

// ---------------------------------------------------------------------------
// line diff (Myers O(ND)) for aria snapshots
// ---------------------------------------------------------------------------
export function lineDiff(ta, tb, maxD = 30000) {
  const a = (ta || '').split('\n').map(hashStr), b = (tb || '').split('\n').map(hashStr);
  const N = a.length, M = b.length;
  if (!ta || !tb) return null;
  const MAX = Math.min(N + M, maxD);
  const off = MAX + 1;
  const V = new Int32Array(2 * MAX + 3);
  for (let D = 0; D <= MAX; D++) {
    for (let k = -D; k <= D; k += 2) {
      let x = (k === -D || (k !== D && V[off + k - 1] < V[off + k + 1])) ? V[off + k + 1] : V[off + k - 1] + 1;
      let y = x - k;
      while (x < N && y < M && a[x] === b[y]) { x++; y++; }
      V[off + k] = x;
      if (x >= N && y >= M) return { lines_a: N, lines_b: M, edits: D, changed_line_ratio: D / (N + M) };
    }
  }
  return { lines_a: N, lines_b: M, edits: null, changed_line_ratio: null, note: 'diff too large' };
}

// ---------------------------------------------------------------------------
// AI snapshot (Playwright MCP style, with [ref=eN]) parsing and ref consistency
// ---------------------------------------------------------------------------
export function parseAiSnapshot(text) {
  if (!text) return [];
  const nodes = [];
  const stack = []; // {indent, node}
  for (const line of text.split('\n')) {
    const m = line.match(/^(\s*)- (.*)$/);
    if (!m) continue;
    const indent = m[1].length;
    let body = m[2];
    if (body.startsWith("'")) {  // YAML single-quoted key (used when the line contains ': ' etc.); '' is an escaped quote
      let i = 1, out = '';
      while (i < body.length) { if (body[i] === "'") { if (body[i + 1] === "'") { out += "'"; i += 2; continue; } break; } out += body[i++]; }
      body = out + body.slice(i + 1);
    }
    if (body.startsWith('/url:')) {
      for (let s = stack.length - 1; s >= 0; s--) if (stack[s].indent < indent) { stack[s].node.url = body.slice(5).trim(); break; }
      continue;
    }
    if (body.startsWith('/')) continue;
    const mm = body.match(/^([a-zA-Z]+)(?: "((?:[^"\\]|\\.)*)")?(.*)$/);
    if (!mm) continue;
    const ref = (mm[3].match(/\[ref=([^\]]+)\]/) || [])[1] || null;
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const node = { role: mm[1], name: mm[2] || '', ref, url: '' };
    nodes.push(node);
    stack.push({ indent, node });
  }
  return nodes;
}

export function refConsistency(ta, tb) {
  if (!ta || !tb) return null;
  const A = parseAiSnapshot(ta).filter(n => n.ref), B = parseAiSnapshot(tb).filter(n => n.ref);
  const idx = list => { const base = new Map(), out = new Map(); for (const n of list) { const k = n.role + '|' + n.name + '|' + n.url; const c = base.get(k) || 0; base.set(k, c + 1); out.set(k + '#' + c, n); } return out; };
  const ma = idx(A), mb = idx(B);
  let matched = 0, same = 0, iMatched = 0, iSame = 0, iTotal = 0;
  for (const n of A) if (INTERACTIVE_AX_ROLES.has(n.role)) iTotal++;
  for (const [k, na] of ma) {
    const nb = mb.get(k); if (!nb) continue;
    matched++; if (na.ref === nb.ref) same++;
    if (INTERACTIVE_AX_ROLES.has(na.role)) { iMatched++; if (na.ref === nb.ref) iSame++; }
  }
  return {
    refs_a: A.length, refs_b: B.length, matched, align_ratio: ratio(matched, A.length), same_ref_ratio: ratio(same, matched),
    interactive_refs_a: iTotal, interactive_matched: iMatched, interactive_align_ratio: ratio(iMatched, iTotal), interactive_same_ref_ratio: ratio(iSame, iMatched),
    max_ref_a: Math.max(0, ...A.map(n => +(n.ref.match(/\d+$/) || [0])[0])), max_ref_b: Math.max(0, ...B.map(n => +(n.ref.match(/\d+$/) || [0])[0])),
  };
}
