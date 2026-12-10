#!/usr/bin/env node
// Compare two captures produced by capture.mjs.
//
// Alignment (per region):
//   pass 1 "path":     same path AND same tag AND same text
//   pass 2 "tagText":  remaining elements, same tag AND same non-empty text (first unused, in document order)
//   pass 3 "pathTag":  remaining elements, same path AND same tag (text differs)
// For every aligned pair and attribute kind we record whether the kind changed.
//
// Kinds: classTokens, id, dataV (names of data-v-* attributes), dataOther (other data-* name=value),
//        aria (aria-* name=value), idref (aria-controls/-labelledby/-describedby/-owns/-activedescendant/
//        -details/-errormessage and for=), role, text, otherAttrs (any remaining attribute name=value), styleLen.
//
// CLI:
//   node compare.mjs --a A.json[#snapshot] --b B.json[#snapshot] [--region topnav ...] [--out prefix] [--examples 8]
//   writes <prefix>.json and <prefix>.md (prefix default: stdout only)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const KINDS = ['classTokens', 'id', 'dataV', 'dataOther', 'aria', 'idref', 'role', 'text', 'otherAttrs', 'styleLen'];
const IDREF_ATTRS = new Set(['aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-owns', 'aria-activedescendant', 'aria-details', 'aria-errormessage', 'for']);

export function features(el) {
  const a = el.attrs || {};
  const names = Object.keys(a).sort();
  const pick = (f) => names.filter(f).map((n) => `${n}=${a[n]}`).join(' | ');
  return {
    classTokens: [...el.classList].sort().join(' '),
    id: el.id ?? '',
    dataV: names.filter((n) => n.startsWith('data-v-')).join(' '),
    dataOther: pick((n) => n.startsWith('data-') && !n.startsWith('data-v-')),
    aria: pick((n) => n.startsWith('aria-')),
    idref: pick((n) => IDREF_ATTRS.has(n)),
    role: a.role ?? '',
    text: el.text ?? '',
    otherAttrs: pick((n) => !['class', 'id', 'role', 'for'].includes(n) && !n.startsWith('data-') && !n.startsWith('aria-')),
    styleLen: String(el.styleLen ?? 0),
  };
}

export function align(A, B) {
  const usedB = new Set();
  const pairs = [];
  const byPathB = new Map(B.map((e, i) => [e.path, i]));
  const remainingA = [];
  A.forEach((e, i) => {
    const j = byPathB.get(e.path);
    if (j !== undefined && !usedB.has(j) && B[j].tag === e.tag && B[j].text === e.text) { usedB.add(j); pairs.push([i, j, 'path']); }
    else remainingA.push(i);
  });
  const rem2 = [];
  for (const i of remainingA) {
    const e = A[i];
    let found = -1;
    if (e.text) for (let j = 0; j < B.length; j++) if (!usedB.has(j) && B[j].tag === e.tag && B[j].text === e.text) { found = j; break; }
    if (found >= 0) { usedB.add(found); pairs.push([i, found, 'tagText']); } else rem2.push(i);
  }
  const unA = [];
  for (const i of rem2) {
    const j = byPathB.get(A[i].path);
    if (j !== undefined && !usedB.has(j) && B[j].tag === A[i].tag) { usedB.add(j); pairs.push([i, j, 'pathTag']); } else unA.push(i);
  }
  const unB = B.map((_, j) => j).filter((j) => !usedB.has(j));
  return { pairs, unA, unB };
}

function lcsLen(x, y) {
  const m = x.length, n = y.length;
  let prev = new Uint16Array(n + 1), cur = new Uint16Array(n + 1);
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    [prev, cur] = [cur, prev];
    cur.fill(0);
  }
  return prev[n];
}

export function compareRegion(RA, RB, { examples = 8, normalize = null } = {}) {
  // optional normalize(string) applied to ids and attribute values before comparing (e.g. to mask a known random prefix)
  const norm = (E) => (normalize ? E.map((e) => ({ ...e, id: e.id && normalize(e.id), attrs: Object.fromEntries(Object.entries(e.attrs).map(([k, v]) => [k, normalize(v)])) })) : E);
  const A = norm(RA.elements), B = norm(RB.elements);
  const { pairs, unA, unB } = align(A, B);
  const kinds = Object.fromEntries(KINDS.map((k) => [k, { changed: 0, presentA: 0, presentB: 0, examples: [] }]));
  const tok = { tokensA: 0, tokensB: 0, removed: 0, added: 0, kept: 0, reassigned: 0 };
  // tokens that exist somewhere in region A: an "added" token that already existed in A on ANOTHER element is "reassigned"
  const allA = new Set(A.flatMap((e) => e.classList));
  const alignedBy = { path: 0, tagText: 0, pathTag: 0 };
  let anyChanged = 0;
  for (const [i, j, how] of pairs) {
    alignedBy[how]++;
    const fa = features(A[i]), fb = features(B[j]);
    let changedHere = false;
    for (const k of KINDS) {
      if (fa[k] !== '' && !(k === 'styleLen' && fa[k] === '0')) kinds[k].presentA++;
      if (fb[k] !== '' && !(k === 'styleLen' && fb[k] === '0')) kinds[k].presentB++;
      if (fa[k] !== fb[k]) {
        kinds[k].changed++;
        if (k !== 'styleLen' && k !== 'text') changedHere = true;
        if (kinds[k].examples.length < examples) kinds[k].examples.push({ path: A[i].path, tag: A[i].tag, text: A[i].text.slice(0, 30), before: fa[k], after: fb[k] });
      }
    }
    if (changedHere) anyChanged++;
    const ta = new Set(A[i].classList), tb = new Set(B[j].classList);
    tok.tokensA += ta.size; tok.tokensB += tb.size;
    for (const t of ta) tb.has(t) ? tok.kept++ : tok.removed++;
    for (const t of tb) if (!ta.has(t)) { tok.added++; if (allA.has(t)) tok.reassigned++; }
  }
  const distinct = (E) => new Set(E.flatMap((e) => e.classList));
  const dA = distinct(A), dB = distinct(B);
  const common = [...dA].filter((t) => dB.has(t));
  const seq = (E) => E.map((e) => `${e.depth}:${e.tag}`);
  const sA = seq(A), sB = seq(B);
  const lcs = lcsLen(sA, sB);
  const maxDepth = (E) => E.reduce((m, e) => Math.max(m, e.depth), 0);
  const countBy = (E, f) => E.reduce((m, e) => { const v = f(e); if (v) m[v] = (m[v] || 0) + 1; return m; }, {});
  return {
    countA: A.length, countB: B.length, aligned: pairs.length, alignedBy,
    unalignedA: unA.length, unalignedB: unB.length,
    unalignedExamplesA: unA.slice(0, examples).map((i) => `${A[i].path} <${A[i].tag}> "${A[i].text.slice(0, 30)}"`),
    unalignedExamplesB: unB.slice(0, examples).map((j) => `${B[j].path} <${B[j].tag}> "${B[j].text.slice(0, 30)}"`),
    elementsWithAnyAttrChange: anyChanged,
    kinds,
    tokenStats: {
      ...tok,
      distinctA: dA.size, distinctB: dB.size, distinctCommon: common.length,
      onlyA: [...dA].filter((t) => !dB.has(t)).slice(0, 60), onlyB: [...dB].filter((t) => !dA.has(t)).slice(0, 60),
    },
    structure: {
      lenA: sA.length, lenB: sB.length, lcs, lcsRatio: +(2 * lcs / Math.max(1, sA.length + sB.length)).toFixed(3),
      identical: sA.join(',') === sB.join(','), maxDepthA: maxDepth(A), maxDepthB: maxDepth(B),
      tagsA: countBy(A, (e) => e.tag), tagsB: countBy(B, (e) => e.tag),
      rolesA: countBy(A, (e) => e.attrs.role), rolesB: countBy(B, (e) => e.attrs.role),
      idsA: A.filter((e) => e.id).length, idsB: B.filter((e) => e.id).length,
    },
  };
}

export function loadSnap(spec) {
  const [file, snap = 'initial'] = spec.split('#');
  const cap = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!cap.snapshots[snap]) throw new Error(`${file}: no snapshot ${snap} (have ${Object.keys(cap.snapshots)})`);
  return { file, snap, cap, regions: cap.snapshots[snap].regions };
}

export function compare(specA, specB, { regions, examples = 8, normalize = null } = {}) {
  const a = loadSnap(specA), b = loadSnap(specB);
  const names = regions || Object.keys(a.regions).filter((n) => b.regions[n]);
  const res = { a: { file: a.file, snapshot: a.snap, variant: a.cap.meta.variant }, b: { file: b.file, snapshot: b.snap, variant: b.cap.meta.variant }, regions: {} };
  for (const n of names) {
    if (a.regions[n]?.missing || b.regions[n]?.missing || !a.regions[n] || !b.regions[n]) { res.regions[n] = { missing: true }; continue; }
    res.regions[n] = compareRegion(a.regions[n], b.regions[n], { examples, normalize });
  }
  // totals
  const tot = { countA: 0, countB: 0, aligned: 0, elementsWithAnyAttrChange: 0, kinds: Object.fromEntries(KINDS.map((k) => [k, { changed: 0, presentA: 0 }])), tokenStats: { tokensA: 0, removed: 0, added: 0, kept: 0, reassigned: 0 } };
  for (const r of Object.values(res.regions)) {
    if (r.missing) continue;
    for (const k of ['countA', 'countB', 'aligned', 'elementsWithAnyAttrChange']) tot[k] += r[k];
    for (const k of KINDS) { tot.kinds[k].changed += r.kinds[k].changed; tot.kinds[k].presentA += r.kinds[k].presentA; }
    for (const k of Object.keys(tot.tokenStats)) tot.tokenStats[k] += r.tokenStats[k];
  }
  res.total = tot;
  return res;
}

const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
export function toMarkdown(res, { maxEx = 2 } = {}) {
  let md = `### ${res.a.variant}#${res.a.snapshot} → ${res.b.variant}#${res.b.snapshot}\n\n`;
  for (const [n, r] of Object.entries(res.regions)) {
    if (r.missing) { md += `**${n}**: missing in one capture\n\n`; continue; }
    md += `**${n}**: elements A=${r.countA} B=${r.countB}, aligned=${r.aligned} (path ${r.alignedBy.path}, tag+text ${r.alignedBy.tagText}, path+tag ${r.alignedBy.pathTag}), unaligned A=${r.unalignedA} B=${r.unalignedB}; elements with any attribute change: ${r.elementsWithAnyAttrChange}/${r.aligned}; class tokens on aligned elements: ${r.tokenStats.tokensA} → removed ${r.tokenStats.removed}, added ${r.tokenStats.added} (of which reassigned from another element of A: ${r.tokenStats.reassigned}); distinct tokens A=${r.tokenStats.distinctA} B=${r.tokenStats.distinctB} common=${r.tokenStats.distinctCommon}; structure identical=${r.structure.identical} (LCS ratio ${r.structure.lcsRatio})\n\n`;
    md += `| kind | changed / aligned | present in A | examples (before → after) |\n|---|---|---|---|\n`;
    for (const k of KINDS) {
      const kk = r.kinds[k];
      const ex = kk.examples.slice(0, maxEx).map((e) => `\`${esc(e.before).slice(0, 70) || '∅'}\` → \`${esc(e.after).slice(0, 70) || '∅'}\``).join('<br>');
      md += `| ${k} | ${kk.changed} / ${r.aligned} | ${kk.presentA} | ${ex} |\n`;
    }
    md += '\n';
  }
  return md;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let a, b, out, examples = 8;
  const regions = [];
  for (let i = 0; i < args.length; i++) {
    const k = args[i], v = args[++i];
    if (k === '--a') a = v; else if (k === '--b') b = v; else if (k === '--out') out = v;
    else if (k === '--region') regions.push(v); else if (k === '--examples') examples = +v;
    else throw new Error('unknown arg ' + k);
  }
  if (!a || !b) { console.error('usage: node compare.mjs --a A.json[#snap] --b B.json[#snap] [--region name] [--out prefix]'); process.exit(2); }
  const res = compare(a, b, { regions: regions.length ? regions : undefined, examples });
  const md = toMarkdown(res);
  if (out) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out + '.json', JSON.stringify(res, null, 1));
    fs.writeFileSync(out + '.md', md);
  }
  console.log(md);
}
