#!/usr/bin/env node
// Recompute all metrics for one or more site directories from raw data (no browser needed).
// Usage: node scripts/measure/analyze.mjs raw/<site_id> [raw/<site_id> ...]
//        node scripts/measure/analyze.mjs --all raw/_pilot
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readJSON, readGzJSON, writeJSON, exists } from './lib/util.mjs';
import { detectTech, classCtx } from './lib/tech.mjs';
import { siteFamilies, siteIdFamilies } from './lib/classify.mjs';
import { annotate, runMetrics, compareRuns, axMap, lineDiff, refConsistency, ariaFallback } from './lib/metrics.mjs';

const require = createRequire(import.meta.url);
const { skeletonCore } = require('./lib/skeleton.js');
export const ANALYSIS_VERSION = 2;   // 2: classifier audit round-1 rule changes (README changelog)

function loadRun(dir) {
  if (!exists(path.join(dir, 'dom.json.gz'))) return null;
  const meta = readJSON(path.join(dir, 'meta.json'), {});
  if (meta.ok !== true) return null; // interrupted / failed capture: never analyse partial files
  const dom = readGzJSON(path.join(dir, 'dom.json.gz'));
  const ax = readGzJSON(path.join(dir, 'ax.json.gz'), null);
  const ev = readJSON(path.join(dir, 'evidence.json'), {});
  const read = f => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch { return null; } };
  return { dom, ax, ev, meta, aria: read('aria.yml'), ai: read('aria_ai.yml'), aiBefore: read('aria_ai_before.yml') };
}

export function analyzeSite(siteDir) {
  const status = readJSON(path.join(siteDir, 'status.json'), {});
  const site = readJSON(path.join(siteDir, 'site.json'), {});
  const out = { analysis_version: ANALYSIS_VERSION, site_id: site.site_id || path.basename(siteDir), url: site.url, group: site.group, status: status.status, run3_status: status.run3_status || null, runs: {} };
  const R = {};
  for (const rn of ['run1', 'run2', 'run3']) R[rn] = loadRun(path.join(siteDir, rn));
  const base = R.run1 || R.run2;
  if (!base) { out.error = 'no captured run'; writeJSON(path.join(siteDir, 'analysis.json'), out); return out; }
  // tech detection on the primary run (run1; run2 if run1 missing)
  base.ev._shadow_roots = base.dom.counts.shadowRoots;
  const det = detectTech(base.ev, base.dom.recs);
  out.tech = det;
  out.tech_run = R.run1 ? 'run1' : 'run2';
  const ctx = classCtx(det);
  // same-shape short-hash families, from the tech run; stored on det so that every classCtx(analysis.tech) consumer gets them
  det.families = ctx.families = { ...siteFamilies(base.dom.recs, ctx), idTemplates: siteIdFamilies(base.dom.recs) };
  out.class_ctx = { libs: [...ctx.libs], atomicSite: ctx.atomicSite, third_party: [...ctx.thirdParty], families: ctx.families };
  for (const rn of ['run1', 'run2', 'run3']) {
    const r = R[rn]; if (!r) continue;
    // run3 counts only when it is a real client-side round trip
    if (rn === 'run3' && r.meta.run3_status !== 'ok') { out.runs.run3 = { excluded: r.meta.run3_status }; R.run3 = null; continue; }
    annotate(r.dom.recs, ctx);
    r.sk = skeletonCore(r.dom.recs, r.dom.docW, r.dom.docH);
    r.axBy = axMap(r.ax);
    const m = runMetrics(r.dom, r.ax, r.sk);
    m.skeleton = {
      roots: r.sk.roots.map(x => ({ rule: x.rule, tag: x.tag, c: x.c, ic: x.ic })),
      guards: r.sk.guards.map(g => ({ rule: g.rule, reason: g.reason, tag: g.tag, c: g.c })),
      rules: [...new Set(r.sk.roots.map(x => x.rule))].sort(),
      interactive_share: r.sk.totalIC ? r.sk.roots.reduce((a, x) => a + x.ic, 0) / r.sk.totalIC : null,
      elements: r.sk.sk.filter(x => x >= 0).length,
    };
    m.counts = r.dom.counts; m.doc_h = r.dom.docH;
    if (!r.ax) m.ax_fallback = ariaFallback(r.aria);
    m.meta = { networkidle_reached: r.meta.networkidle_reached, http_status: r.meta.http_status, screenshot_mode: r.meta.screenshot_mode, url_final: r.meta.url_at_capture || r.meta.url_final, pre_steps_ok: r.meta.pre_steps_ok, ax_missing: r.meta.ax_missing };
    out.runs[rn] = m;
  }
  // ---- stability ----
  const vis = r => r.dom.recs.map((x, i) => i).filter(i => r.dom.recs[i].it && r.dom.recs[i].v);
  const skelAll = r => r.dom.recs.map((x, i) => i).filter(i => r.sk.sk[i] >= 0);
  const skelInter = r => skelAll(r).filter(i => r.dom.recs[i].it && r.dom.recs[i].v);
  out.stability = {};
  for (const [name, a, b] of [['r1_r2', 'run1', 'run2'], ['r1_r3', 'run1', 'run3']]) {
    const A = R[a], B = R[b];
    if (!A || !B) continue;
    out.stability[name] = {
      skel_all: compareRuns(A.dom, B.dom, skelAll(A), skelAll(B), A.axBy, B.axBy),
      skel_inter: compareRuns(A.dom, B.dom, skelInter(A), skelInter(B), A.axBy, B.axBy),
      page_inter: compareRuns(A.dom, B.dom, vis(A), vis(B), A.axBy, B.axBy),
      aria_diff: lineDiff(A.aria, B.aria),
      ai_refs: refConsistency(A.ai, B.ai),
    };
  }
  if (R.run3 && R.run3.aiBefore) out.stability.r3_roundtrip_refs = refConsistency(R.run3.aiBefore, R.run3.ai);
  writeJSON(path.join(siteDir, 'analysis.json'), out);
  return out;
}

// CLI
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  let dirs = [];
  if (args[0] === '--all') {
    const root = args[1] || 'raw';
    dirs = fs.readdirSync(root).filter(d => !d.startsWith('_') && exists(path.join(root, d, 'status.json'))).map(d => path.join(root, d));
  } else dirs = args;
  for (const d of dirs) {
    const t0 = Date.now();
    try { const o = analyzeSite(d); console.log(`${d}: ok (${Date.now() - t0}ms) techs=${(o.tech?.techs || []).map(t => t.id).join(',')}`); }
    catch (e) { console.log(`${d}: ERROR ${e.stack}`); }
  }
}
