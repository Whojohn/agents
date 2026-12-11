#!/usr/bin/env node
// Aggregate raw/<site_id>/analysis.json into results CSVs.
// Usage: node scripts/measure/summarize.mjs [--raw-dir raw] [--out results] [--reanalyze] [--audit [--audit-seed KEY]
//          [--audit-out FILE] [--audit-exclude CSV[,CSV...]]]
//   --reanalyze     : recompute analysis.json from raw data first (after classifier changes)
//   --audit         : also write a classifier audit sample (50 tokens per class category)
//   --audit-seed    : seed key for the sample (default 20261211 = round 1); keys used: "<KEY>|<category>", "<KEY>|<category>|instance"
//   --audit-out     : output file (default <out>/classifier_audit_sample.csv); a bare file name goes to <out>/.
//                     An existing file is never overwritten (the run stops with an error).
//   --audit-exclude : CSV file(s) with a `token` column; those token strings are removed from the population (all sites)
//                     before sampling, so a later round never re-draws tokens an earlier round already audited
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJSON, readGzJSON, toCSV, parseCSV, ensureDir, exists, median, seededSample, rng, SEED } from './lib/util.mjs';
import { analyzeSite } from './analyze.mjs';
import { CATS, annotate } from './lib/metrics.mjs';
import { classCtx } from './lib/tech.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { skeletonCore } = require('./lib/skeleton.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const A = {}; { const a = process.argv.slice(2); for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); if (a[i + 1] && !a[i + 1].startsWith('--')) A[k] = a[++i]; else A[k] = true; } }
const rawDir = path.resolve(ROOT, A['raw-dir'] || 'raw');
const outDir = ensureDir(path.resolve(ROOT, A.out || 'results'));
// audit output: decided up front so that an existing sample file stops the run before anything is written
const auditOut = typeof A['audit-out'] === 'string' ? (A['audit-out'].includes('/') ? path.resolve(ROOT, A['audit-out']) : path.join(outDir, A['audit-out'])) : path.join(outDir, 'classifier_audit_sample.csv');
if (A.audit && exists(auditOut)) { console.error(`audit: ${path.relative(ROOT, auditOut)} exists -- refusing to overwrite (pick another --audit-out)`); process.exit(2); }

const siteDirs = fs.readdirSync(rawDir).filter(d => !d.startsWith('_') && exists(path.join(rawDir, d, 'status.json'))).sort().map(d => path.join(rawDir, d));
if (A.reanalyze) for (const d of siteDirs) { try { analyzeSite(d); } catch (e) { console.error('analyze failed', d, e.message); } }

// Optional dedup map (input_site_id → measured_site_id): one measured page can stand for several expected techs.
const dedupPath = path.resolve(ROOT, A['dedup-map'] || 'data/sites_dedup_map.csv');
const dedup = new Map();  // measured_site_id -> { techs:[], inputs:[] }
if (exists(dedupPath)) {
  for (const m of parseCSV(fs.readFileSync(dedupPath, 'utf8'))) {
    const k = m.measured_site_id || m.input_site_id; if (!k) continue;
    if (!dedup.has(k)) dedup.set(k, { techs: [], inputs: [] });
    const e = dedup.get(k);
    if (m.expected_tech && !e.techs.includes(m.expected_tech)) e.techs.push(m.expected_tech);
    if (m.input_site_id && !e.inputs.includes(m.input_site_id)) e.inputs.push(m.input_site_id);
  }
}

const r6 = x => (x === null || x === undefined || !Number.isFinite(x) ? null : +x.toFixed(4));
const TECH_EXCLUDE = new Set(['sass/less/stylus']);

function techCols(an) {
  const T = (an.tech && an.tech.techs) || [];
  const by = cat => T.filter(t => t.category === cat && !TECH_EXCLUDE.has(t.id) && !t.minor).map(t => t.id).join(';');
  const versions = T.map(t => { const v = t.version || t.version_hint || t.router || t.major_hint; return v ? `${t.id}=${t.router && t.version ? t.version + '/' + t.router : v}` : null; }).filter(Boolean).join('; ');
  const ev = Object.fromEntries(T.filter(t => !TECH_EXCLUDE.has(t.id)).map(t => [t.id, t.evidence]));
  return {
    tech_detected: T.filter(t => !TECH_EXCLUDE.has(t.id) && !t.minor).map(t => t.id).join(';'),
    tech_minor: T.filter(t => t.minor).map(t => `${t.id}(coverage=${t.coverage})`).join(';'),
    tech_coverage: T.filter(t => t.coverage !== undefined).map(t => `${t.id}=${t.coverage}`).join(';'),
    tech_framework: by('framework'), tech_meta_framework: by('meta-framework'), tech_styling: by('styling'), tech_ui: by('ui'), tech_icons: by('icons'), tech_other: [by('library'), by('generator')].filter(Boolean).join(';'),
    tech_versions: versions,
    tech_weak: T.filter(t => t.confidence).map(t => `${t.id}:${t.confidence}`).join('; '),
    tech_evidence: JSON.stringify(ev),
    css_preprocessor: 'undetectable',
  };
}

function clsCols(prefix, c) {
  const o = {};
  if (!c) return o;
  o[`${prefix}_elements`] = c.elements; o[`${prefix}_tokens_inst`] = c.tokens_inst; o[`${prefix}_tokens_uniq`] = c.tokens_uniq;
  for (const k of CATS) {
    o[`${prefix}_${k}_inst`] = c[`${k}_inst`]; o[`${prefix}_${k}_inst_ratio`] = r6(c[`${k}_inst_ratio`]);
    o[`${prefix}_${k}_uniq`] = c[`${k}_uniq`]; o[`${prefix}_${k}_uniq_ratio`] = r6(c[`${k}_uniq_ratio`]);
  }
  return o;
}
function idCols(prefix, c) {
  if (!c) return {};
  return { [`${prefix}_with_id`]: c.elements_with_id, [`${prefix}_auto`]: c.auto, [`${prefix}_auto_ratio`]: r6(c.auto_ratio), [`${prefix}_semantic_ratio`]: r6(c.semantic_ratio), [`${prefix}_auto_rules`]: Object.entries(c.subrules).filter(([k]) => k.startsWith('auto:')).map(([k, v]) => `${k.slice(5)}=${v}`).join('; ') };
}
const IT_KEYS = ['visible', 'invisible', 'fake_buttons', 'fake_ratio', 'testid_ratio', 'testid_ext_ratio', 'named_ratio', 'namesrc_aria-label', 'namesrc_aria-labelledby', 'namesrc_contents', 'namesrc_title', 'namesrc_alt', 'namesrc_label', 'namesrc_placeholder', 'namesrc_value/implicit', 'namesrc_other', 'btnlink', 'btnlink_nameless', 'btnlink_nameless_ratio', 'nameless_btnlink_of_interactive', 'fake_generic', 'fake_generic_ratio', 'id_ratio', 'nonauto_id_ratio', 'nonhash_class_ratio', 'semantic_class_ratio', 'link_href_ratio', 'shadow_ratio', 'ax_ignored'];
function itCols(prefix, c) {
  if (!c) return {};
  const o = {};
  for (const k of IT_KEYS) o[`${prefix}_${k.replace('/', '_')}`] = typeof c[k] === 'number' && !Number.isInteger(c[k]) ? r6(c[k]) : c[k];
  return o;
}
const ST_KEYS = ['n_a', 'n_b', 'matched', 'align_ratio', 'ambiguous_ratio', 'id_change_rate', 'id_pairs', 'id_auto_change_rate', 'id_semantic_change_rate', 'class_elem_change_rate', 'class_token_change_rate', 'class_hash_token_change_rate', 'class_library_token_change_rate', 'class_atomic_token_change_rate', 'class_semantic_token_change_rate', 'aria_elem_change_rate', 'aria_attr_change_rate', 'data_elem_change_rate', 'data_attr_change_rate', 'datav_elem_change_rate', 'name_change_rate', 'name_pairs'];
function stCols(prefix, c) {
  if (!c) return {};
  const o = {};
  for (const k of ST_KEYS) o[`${prefix}_${k}`] = typeof c[k] === 'number' && !Number.isInteger(c[k]) ? r6(c[k]) : c[k];
  return o;
}

const rows = [];
for (const d of siteDirs) {
  const st = readJSON(path.join(d, 'status.json'), {});
  const site = readJSON(path.join(d, 'site.json'), {});
  const an = readJSON(path.join(d, 'analysis.json'), null);
  const row = {
    site_id: site.site_id, url: site.url, group: site.group, expected_tech: site.expected_tech, role: site.role,
    expected_tech_all: (dedup.get(site.site_id) || { techs: [site.expected_tech] }).techs.join(';'), input_site_ids: (dedup.get(site.site_id) || { inputs: [site.site_id] }).inputs.join(';'),
    status: st.status, reason: st.reason || (an && an.error) || '', duration_s: st.duration_s, run3_status: st.run3_status || '',
    pre_steps_failed: st.pre_steps_failed ? 1 : '',
  };
  const r1 = st.runs && st.runs.run1 || {};
  Object.assign(row, { http_status: r1.http_status, networkidle_r1: r1.networkidle_reached, networkidle_r2: st.runs && st.runs.run2 ? st.runs.run2.networkidle_reached : '', screenshot_mode_r1: r1.screenshot_mode || '' });
  if (an && an.runs && an.runs.run1) {
    Object.assign(row, techCols(an));
    const m = an.runs.run1;
    Object.assign(row, { title: '', elements: m.counts.elements, open_shadow_roots: m.counts.shadowRoots, iframes: m.counts.iframes, svg_internal_skipped: m.counts.svgInternalSkipped, dom_truncated: m.counts.truncated ? 1 : 0, doc_height: m.doc_h, ax_method: m.ax_method });
    Object.assign(row, clsCols('pg_cls', m.page.cls), clsCols('sk_cls', m.skel.cls));
    Object.assign(row, idCols('pg_id', m.page.id), idCols('sk_id', m.skel.id));
    Object.assign(row, itCols('pg_it', m.page.inter), itCols('sk_it', m.skel.inter));
    if (m.ax_fallback) Object.assign(row, { ariafb_btnlink_nameless_ratio: r6(m.ax_fallback.btnlink_nameless_ratio) });
    Object.assign(row, { sk_rules: m.skeleton.rules.join(';') || 'none', sk_roots: m.skeleton.roots.length, sk_guards: m.skeleton.guards.map(g => `${g.rule}@${g.tag}(${g.reason})`).join('; '), sk_elements: m.skeleton.elements, sk_inter_share: r6(m.skeleton.interactive_share) });
    const s12 = an.stability && an.stability.r1_r2, s13 = an.stability && an.stability.r1_r3;
    if (s12) {
      Object.assign(row, stCols('st12_sk', s12.skel_all), stCols('st12_ski', s12.skel_inter), stCols('st12_pgi', s12.page_inter));
      Object.assign(row, { st12_aria_snapshot_changed_line_ratio: r6(s12.aria_diff && s12.aria_diff.changed_line_ratio), st12_ref_align_ratio: r6(s12.ai_refs && s12.ai_refs.align_ratio), st12_ref_same_ratio: r6(s12.ai_refs && s12.ai_refs.same_ref_ratio), st12_ref_inter_same_ratio: r6(s12.ai_refs && s12.ai_refs.interactive_same_ref_ratio) });
    }
    if (s13) {
      Object.assign(row, stCols('st13_sk', s13.skel_all), stCols('st13_ski', s13.skel_inter), stCols('st13_pgi', s13.page_inter));
      Object.assign(row, { st13_aria_snapshot_changed_line_ratio: r6(s13.aria_diff && s13.aria_diff.changed_line_ratio), st13_ref_same_ratio: r6(s13.ai_refs && s13.ai_refs.same_ref_ratio), st13_ref_inter_same_ratio: r6(s13.ai_refs && s13.ai_refs.interactive_same_ref_ratio) });
    }
    const rt = an.stability && an.stability.r3_roundtrip_refs;
    if (rt) Object.assign(row, { rt_ref_align_ratio: r6(rt.align_ratio), rt_ref_same_ratio: r6(rt.same_ref_ratio), rt_ref_inter_same_ratio: r6(rt.interactive_same_ref_ratio) });
    const errs = ['run1', 'run2', 'run3'].flatMap(rn => (st.runs && st.runs[rn] && st.runs[rn].errors || []).map(e => rn + ':' + e));
    row.errors = errs.join(' | ').slice(0, 500);
  }
  rows.push(row);
}
const allCols = [...[...new Set(rows.flatMap(r => Object.keys(r)))].filter(c => c !== 'title' && c !== 'errors'), 'errors'];
fs.writeFileSync(path.join(outDir, 'site_metrics.csv'), toCSV(rows, allCols));
console.log(`site_metrics.csv: ${rows.length} rows, ${allCols.length} columns`);

// ---- by_tech / by_group ----
const NON_METRIC = new Set(['site_id', 'url', 'group', 'expected_tech', 'role', 'status', 'reason', 'run3_status', 'http_status', 'screenshot_mode_r1', 'pre_steps_failed', 'dom_truncated']);
const metricCols = allCols.filter(c => !NON_METRIC.has(c) && !c.startsWith('tech_') && rows.some(r => typeof r[c] === 'number'));
const okRows = rows.filter(r => (r.status === 'ok' || r.status === 'partial' || r.status === 'timeout') && r.tech_detected !== undefined);
function aggregate(groupKeyFn, keyName) {
  const groups = new Map();
  for (const r of okRows) for (const g of groupKeyFn(r)) { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); }
  const out = [];
  for (const [g, rs] of [...groups].sort((a, b) => a[0].localeCompare(b[0]))) {
    for (const c of metricCols) {
      const xs = rs.map(r => r[c]).filter(x => typeof x === 'number' && Number.isFinite(x));
      if (!xs.length) continue;
      out.push({ [keyName]: g, metric: c, n: xs.length, n_sites_in_group: rs.length, median: r6(median(xs)), min: r6(Math.min(...xs)), max: r6(Math.max(...xs)), sites: rs.map(r => r.site_id).join(';').slice(0, 300) });
    }
  }
  return out;
}
const byTech = aggregate(r => ['ALL', ...((r.tech_detected || '').split(';').filter(Boolean).map(t => t)), ...(!r.tech_framework && !r.tech_meta_framework ? ['no-framework-detected'] : [])], 'tech');
fs.writeFileSync(path.join(outDir, 'by_tech.csv'), toCSV(byTech, ['tech', 'metric', 'n', 'median', 'min', 'max', 'n_sites_in_group', 'sites']));
// groups: ALL, each input group, and expected:<tech> (a deduplicated page belongs to every expected tech it stands for)
const byGroup = aggregate(r => ['ALL', r.group || 'unknown', ...String(r.expected_tech_all || r.expected_tech || '').split(';').filter(Boolean).map(t => 'expected:' + t)], 'group');
fs.writeFileSync(path.join(outDir, 'by_group.csv'), toCSV(byGroup, ['group', 'metric', 'n', 'median', 'min', 'max', 'n_sites_in_group', 'sites']));
console.log(`by_tech.csv: ${byTech.length} rows; by_group.csv: ${byGroup.length} rows`);

// ---- classifier audit sample ----
// Population per category: distinct (site_id, token) pairs from the primary run (run1) of every analysed site.
// Sampling: list sorted by (site_id, token), Fisher-Yates with mulberry32 seeded by "<seed>|<category>", first 50.
// Context instance: one occurrence picked with rng("<seed>|<category>|instance"). Round 1: seed 20261211;
// round 2: seed "20261211|audit-round2" with --audit-exclude results/classifier_audit_sample.csv.
if (A.audit) {
  const auditSeed = typeof A['audit-seed'] === 'string' ? A['audit-seed'] : String(SEED);
  const excluded = new Set();
  if (typeof A['audit-exclude'] === 'string') for (const f of A['audit-exclude'].split(',')) {
    const rows = parseCSV(fs.readFileSync(path.resolve(ROOT, f), 'utf8'));
    if (!rows.length || !('token' in rows[0])) { console.error(`audit: ${f} has no token column`); process.exit(2); }
    rows.forEach(r => excluded.add(r.token));
  }
  const loadCtx = d => {
    const an = readJSON(path.join(d, 'analysis.json'), null);
    if (!an || !an.tech || !exists(path.join(d, an.tech_run || 'run1', 'dom.json.gz'))) return null;
    const dom = readGzJSON(path.join(d, an.tech_run || 'run1', 'dom.json.gz'));
    annotate(dom.recs, classCtx(an.tech));   // an.tech carries the site's short-hash families (analyze.mjs)
    const sk = skeletonCore(dom.recs, dom.docW, dom.docH);
    return { an, dom, sk };
  };
  const pop = { hash: new Map(), library: new Map(), atomic: new Map(), semantic: new Map() };
  for (const d of siteDirs) {
    const L = loadCtx(d); if (!L) continue;
    L.dom.recs.forEach(r => {
      if (!r.c) return;
      r.c.split(' ').forEach((t, k) => {
        const [cat, rule] = r._cls[k];
        const key = L.an.site_id + '\u0000' + t;
        const e = pop[cat].get(key);
        if (e) e.count++; else pop[cat].set(key, { dir: d, site_id: L.an.site_id, token: t, rule, count: 1 });
      });
    });
  }
  const picks = [];
  for (const cat of CATS) {
    const all = [...pop[cat].values()];
    const list = all.filter(p => !excluded.has(p.token)).sort((a, b) => (a.site_id + '\u0000' + a.token).localeCompare(b.site_id + '\u0000' + b.token));
    if (excluded.size) console.log(`audit ${cat}: population ${all.length} (site,token) pairs, ${all.length - list.length} removed by --audit-exclude, ${list.length} left`);
    const R = rng(`${auditSeed}|${cat}|instance`);
    seededSample(list, 50, `${auditSeed}|${cat}`).forEach((p, n) => picks.push({ ...p, cat, n, popSize: list.length, instPick: R() }));
  }
  const out = [];
  const byDir = new Map(); for (const p of picks) { if (!byDir.has(p.dir)) byDir.set(p.dir, []); byDir.get(p.dir).push(p); }
  for (const [d, ps] of byDir) {
    const L = loadCtx(d);
    for (const p of ps) {
      const inst = [];
      L.dom.recs.forEach((r, i) => { if (r.c && r.c.split(' ').includes(p.token)) inst.push(i); });
      const i = inst[Math.floor(p.instPick * inst.length)];
      const r = L.dom.recs[i], par = r.p >= 0 ? L.dom.recs[r.p] : null;
      out.push({ sample_id: `${p.cat}-${String(p.n + 1).padStart(2, '0')}`, category: p.cat, rule: p.rule, token: p.token, site_id: p.site_id, population_size: p.popSize, tag: r.t, elem_id: r.id || '', other_classes_same_element: r.c.split(' ').filter(x => x !== p.token).join(' ').slice(0, 200), parent_tag: par ? par.t : '', parent_classes: par && par.c ? par.c.slice(0, 200) : '', elem_text: (r.x || '').slice(0, 80), in_skeleton: L.sk.sk[i] >= 0 ? 1 : 0, token_instances_on_site: p.count, human_label: '' });
    }
  }
  out.sort((a, b) => a.sample_id.localeCompare(b.sample_id));
  const leaked = out.filter(r => excluded.has(r.token)).length;
  if (leaked) { console.error(`audit: ${leaked} sampled tokens are in --audit-exclude (bug)`); process.exit(3); }
  fs.writeFileSync(auditOut, toCSV(out));
  console.log(`${path.relative(ROOT, auditOut)}: ${out.length} rows (seed "${auditSeed}", ${excluded.size} excluded token strings)`);
}
