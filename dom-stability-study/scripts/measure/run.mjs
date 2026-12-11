#!/usr/bin/env node
// Usage:
//   node scripts/measure/run.mjs --sites data/sites.csv --concurrency 3 [--only id1,id2] [--resume] [--retry-failed]
//        [--raw-dir raw] [--log logs/measure-run.log] [--site-timeout 240] [--no-analyze]
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCSV, readJSON, exists, ensureDir, makeLogger, writeJSON } from './lib/util.mjs';
import { measureSite } from './lib/collect.mjs';
import { analyzeSite } from './analyze.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function args() {
  const a = process.argv.slice(2), o = {};
  for (let i = 0; i < a.length; i++) {
    if (!a[i].startsWith('--')) continue;
    const k = a[i].slice(2);
    if (i + 1 < a.length && !a[i + 1].startsWith('--')) { o[k] = a[++i]; } else o[k] = true;
  }
  return o;
}

const A = args();
const sitesFile = path.resolve(ROOT, A.sites || 'data/sites.csv');
const rawDir = path.resolve(ROOT, A['raw-dir'] || 'raw');
const logFile = path.resolve(ROOT, A.log || 'logs/measure-run.log');
const conc = Math.min(3, Math.max(1, parseInt(A.concurrency || '3', 10)));
const siteTimeout = parseInt(A['site-timeout'] || '240', 10) * 1000;
const only = A.only ? new Set(String(A.only).split(',').map(s => s.trim())) : null;
const log = makeLogger(logFile);

let sites = parseCSV(fs.readFileSync(sitesFile, 'utf8'));
for (const s of sites) {
  if (s.pre_steps) {
    try { s.pre_steps = JSON.parse(s.pre_steps); } catch (e) { log(`WARN ${s.site_id}: pre_steps is not valid JSON, ignored: ${e.message}`); s.pre_steps = null; }
  } else s.pre_steps = null;
}
// dedupe by site_id (first wins)
const seen = new Set();
sites = sites.filter(s => s.site_id && s.url && !seen.has(s.site_id) && seen.add(s.site_id));
if (only) sites = sites.filter(s => only.has(s.site_id));
if (A.resume) {
  sites = sites.filter(s => {
    const st = readJSON(path.join(rawDir, s.site_id, 'status.json'), null);
    if (!st || !st.finished) return true;
    if (A['retry-failed'] && (st.status === 'failed' || st.status === 'timeout')) return true;
    return false;
  });
}
ensureDir(rawDir);
log(`START sites=${sites.length} concurrency=${conc} raw=${path.relative(ROOT, rawDir)} file=${path.relative(ROOT, sitesFile)}`);

async function one(site) {
  const siteDir = path.join(rawDir, site.site_id);
  // fresh directory for a (re)measurement
  if (exists(siteDir)) fs.rmSync(siteDir, { recursive: true, force: true });
  ensureDir(siteDir);
  writeJSON(path.join(siteDir, 'site.json'), site);
  const state = { browser: null, aborted: false };
  let timer;
  const t0 = Date.now();
  const timeout = new Promise(res => { timer = setTimeout(async () => { state.aborted = true; log(`${site.site_id} TIMEOUT after ${siteTimeout / 1000}s, closing browser`); try { await state.browser?.close(); } catch (e) {} res('timeout'); }, siteTimeout); });
  let st;
  try {
    const r = await Promise.race([measureSite(site, siteDir, log, state), timeout]);
    if (r === 'timeout') {
      // measureSite will finish shortly after the browser is closed and write status 'timeout'
      await new Promise(r2 => setTimeout(r2, 3000));
    }
    st = readJSON(path.join(siteDir, 'status.json'), { status: 'unknown' });
    if (r === 'timeout' && !st.finished) { st.status = 'timeout'; st.finished = true; writeJSON(path.join(siteDir, 'status.json'), st); }
  } catch (e) {
    st = { site_id: site.site_id, status: 'failed', reason: e.message, finished: true };
    writeJSON(path.join(siteDir, 'status.json'), st);
  } finally { clearTimeout(timer); }
  log(`${site.site_id} DONE status=${st.status} run3=${st.run3_status || '-'} ${Math.round((Date.now() - t0) / 1000)}s ${st.reason ? 'reason=' + st.reason : ''}`);
  if (!A['no-analyze'] && (st.status === 'ok' || st.status === 'partial' || st.status === 'timeout')) {
    try { analyzeSite(siteDir); } catch (e) { log(`${site.site_id} ANALYZE ERROR ${e.stack.split('\n').slice(0, 3).join(' | ')}`); }
  }
}

const queue = sites.slice();
await Promise.all(Array.from({ length: conc }, async () => {
  while (queue.length) {
    const s = queue.shift();
    try { await one(s); } catch (e) { log(`${s.site_id} FATAL ${e.message}`); }
  }
}));
log('END');
