// Playwright orchestration: run1 / run2 / run3 for one site.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, writeJSON, writeGzJSON, sleep } from './util.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { INPAGE_SRC } = require('./inpage.js');
const PW_VERSION = require('playwright/package.json').version;

export const CFG = {
  viewport: { width: 1440, height: 900 },
  gotoTimeout: 30000,
  idleTimeout: 30000,
  extraWait: 2000,
  runGap: 5000,
  navQuietTimeout: 15000,
  screenshotMaxH: 8000,
  jpegQuality: 70,
  ariaTimeout: 30000,
};

async function ensureInpage(page) { return page.evaluate(INPAGE_SRC); }

// ---- network tracking (for SPA navigations, where load-state networkidle does not re-fire) ----
function trackNetwork(page) {
  const inflight = new Set();
  let last = Date.now();
  const on = r => { inflight.add(r); last = Date.now(); };
  const off = r => { inflight.delete(r); last = Date.now(); };
  page.on('request', on); page.on('requestfinished', off); page.on('requestfailed', off);
  return {
    async quiet(timeout, idleMs = 500) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        // ignore long-lived streams (websocket/eventsource are not 'request's; long-poll may never finish)
        if (inflight.size === 0 && Date.now() - last >= idleMs) return { reached: true, ms: Date.now() - t0 };
        await sleep(100);
      }
      return { reached: false, ms: Date.now() - t0, inflight: inflight.size };
    },
  };
}

async function openAndSettle(page, url, meta) {
  const t0 = Date.now();
  let resp = null;
  try {
    resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: CFG.gotoTimeout });
  } catch (e) {
    meta.goto_error = String(e.message || e).split('\n')[0].slice(0, 200);
    // continue only if something was committed
    if (!page.url() || page.url() === 'about:blank') throw new Error('goto_failed: ' + meta.goto_error);
  }
  meta.http_status = resp ? resp.status() : null;
  meta.goto_ms = Date.now() - t0;
  const t1 = Date.now();
  try { await page.waitForLoadState('networkidle', { timeout: CFG.idleTimeout }); meta.networkidle_reached = true; }
  catch (e) { meta.networkidle_reached = false; }
  meta.networkidle_wait_ms = Date.now() - t1;
  await sleep(CFG.extraWait);
  meta.url_final = page.url();
  return resp;
}

async function applyPreSteps(page, preSteps, net, meta) {
  if (!preSteps) return;
  const steps = Array.isArray(preSteps) ? preSteps : [preSteps];
  const res = [];
  for (const st of steps) {
    const r = { type: st.type, selector: st.selector };
    try {
      if (st.type === 'fill_and_click') {
        for (const [sel, val] of (st.fills || [])) await page.locator(sel).first().fill(String(val), { timeout: 10000 });
      } else if (st.type !== 'click') throw new Error('unknown pre_step type ' + st.type);
      const urlBefore = page.url();
      await page.locator(st.selector).first().click({ timeout: 10000 });
      // wait for a navigation / route change and network quiet
      const t0 = Date.now();
      while (Date.now() - t0 < 10000 && page.url() === urlBefore) await sleep(200);
      try { await page.waitForLoadState('networkidle', { timeout: CFG.idleTimeout }); } catch (e) {}
      const q = await net.quiet(CFG.idleTimeout);
      await sleep(CFG.extraWait);
      r.ok = true; r.url_after = page.url(); r.url_changed = page.url() !== urlBefore; r.quiet = q.reached;
    } catch (e) {
      r.ok = false; r.error = String(e.message || e).split('\n')[0].slice(0, 200);
    }
    res.push(r);
    if (!r.ok) break;
  }
  meta.pre_steps = res;
  meta.pre_steps_ok = res.every(r => r.ok);
}

// ---- CDP accessibility for interactive elements ----
function nameSourceOf(axNode) {
  const nm = axNode && axNode.name;
  if (!nm || !nm.value || !String(nm.value).trim()) return 'none';
  const srcs = nm.sources || [];
  const win = srcs.find(s => s.value !== undefined && !s.superseded && !s.invalid);
  if (!win) return 'unknown';
  if (win.type === 'relatedElement' && win.attribute === 'aria-labelledby') return 'aria-labelledby';
  if (win.type === 'attribute' && win.attribute === 'aria-label') return 'aria-label';
  if (win.type === 'relatedElement' && /label/.test(win.nativeSource || '')) return 'label';
  if (win.type === 'contents') return 'contents';
  if (win.type === 'placeholder' || win.attribute === 'placeholder' || win.attribute === 'aria-placeholder') return 'placeholder';
  if (win.attribute === 'title' || win.nativeSource === 'title') return 'title';
  if (win.attribute === 'alt') return 'alt';
  if (win.attribute === 'value' || win.type === 'implicit') return 'value/implicit';
  return 'other:' + (win.attribute || win.nativeSource || win.type);
}

async function axForInteractive(page) {
  const client = await page.context().newCDPSession(page);
  try {
    await client.send('DOM.enable');
    await client.send('Accessibility.enable');
    // content-visibility:auto subtrees off-screen are "notRendered" (ignored) in Chrome's AX tree.
    // Force rendering through an inspector stylesheet (not a DOM node) during the AX query only.
    let sheetId = null;
    try {
      await client.send('CSS.enable');
      const ft = await client.send('Page.getFrameTree');
      const st = await client.send('CSS.createStyleSheet', { frameId: ft.frameTree.frame.id });
      sheetId = st.styleSheetId;
      await client.send('CSS.setStyleSheetText', { styleSheetId: sheetId, text: '* { content-visibility: visible !important; }' });
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    } catch (e) { sheetId = null; }
    const { result } = await client.send('Runtime.evaluate', { expression: 'window.__dsm_inter', returnByValue: false });
    if (!result || !result.objectId) throw new Error('no __dsm_inter');
    const props = await client.send('Runtime.getProperties', { objectId: result.objectId, ownProperties: true });
    const items = props.result.filter(p => /^\d+$/.test(p.name) && p.value && p.value.objectId).sort((a, b) => +a.name - +b.name);
    const backend = new Array(items.length).fill(null);
    for (let k = 0; k < items.length; k += 50) {
      await Promise.all(items.slice(k, k + 50).map(async (p, j) => {
        try { const d = await client.send('DOM.describeNode', { objectId: p.value.objectId }); backend[k + j] = d.node.backendNodeId; } catch (e) {}
      }));
    }
    const full = await client.send('Accessibility.getFullAXTree', {});
    const byBackend = new Map();
    for (const n of full.nodes) if (n.backendDOMNodeId) byBackend.set(n.backendDOMNodeId, n);
    const out = [];
    let missing = 0, partialUsed = 0;
    for (let k = 0; k < backend.length; k++) {
      const b = backend[k];
      let n = b ? byBackend.get(b) : null;
      if (!n && b) {
        try { const pr = await client.send('Accessibility.getPartialAXTree', { backendNodeId: b, fetchRelatives: false }); n = pr.nodes.find(x => x.backendDOMNodeId === b) || pr.nodes[0]; partialUsed++; } catch (e) {}
      }
      if (!n) { missing++; out.push(null); continue; }
      const o = {
        role: n.role ? n.role.value : null,
        name: n.name && n.name.value ? String(n.name.value).slice(0, 120) : '',
        src: nameSourceOf(n),
        ign: n.ignored ? 1 : 0,
      };
      if (n.ignored && n.ignoredReasons) o.ir = n.ignoredReasons.map(x => x.name).join(',');
      out.push(o);
    }
    if (sheetId) { try { await client.send('CSS.setStyleSheetText', { styleSheetId: sheetId, text: '' }); } catch (e) {} }
    return { method: 'cdp', nodes: out, missing, partialUsed, axTreeSize: full.nodes.length, cvOverride: !!sheetId };
  } finally {
    try { await client.detach(); } catch (e) {}
  }
}

// ---- one capture ----
export async function capture(page, dir, meta, { aiBefore } = {}) {
  ensureDir(dir);
  const errors = meta.errors || (meta.errors = []);
  const t0 = Date.now();
  await ensureInpage(page);
  meta.block_check = await page.evaluate(() => window.__dsm.blockCheck());
  // 1) HTML
  try { fs.writeFileSync(path.join(dir, 'page.html'), await page.content()); } catch (e) { errors.push('html:' + e.message.slice(0, 120)); }
  // 2) aria snapshot (default mode, body)
  try {
    const aria = await page.locator('body').ariaSnapshot({ timeout: CFG.ariaTimeout });
    fs.writeFileSync(path.join(dir, 'aria.yml'), aria);
    meta.aria_lines = aria.split('\n').length;
  } catch (e) { errors.push('aria:' + e.message.slice(0, 120)); }
  // 3) AI snapshot (what Playwright MCP browser_snapshot returns: page.ariaSnapshot({mode:'ai'}))
  try {
    const ai = await page.ariaSnapshot({ mode: 'ai', timeout: CFG.ariaTimeout });
    fs.writeFileSync(path.join(dir, 'aria_ai.yml'), ai);
    meta.ai_lines = ai.split('\n').length;
  } catch (e) { errors.push('aria_ai:' + e.message.slice(0, 120)); }
  if (aiBefore) fs.writeFileSync(path.join(dir, 'aria_ai_before.yml'), aiBefore);
  // 4) DOM records + evidence
  await ensureInpage(page);
  const col = await page.evaluate(() => window.__dsm.collect());
  meta.collect_ms = col.ms; meta.title = col.title; meta.doc_w = col.docW; meta.doc_h = col.docH; meta.counts = col.counts;
  meta.url_at_capture = col.url;
  // 5) accessibility via CDP
  let ax = null;
  try { ax = await axForInteractive(page); meta.ax_method = 'cdp'; meta.ax_missing = ax.missing; meta.ax_partial_used = ax.partialUsed; meta.ax_cv_override = ax.cvOverride; }
  catch (e) { errors.push('ax:' + String(e.message).slice(0, 120)); meta.ax_method = 'aria-snapshot-fallback'; }
  try { await page.evaluate(() => window.__dsm.releaseRefs()); } catch (e) {}
  writeGzJSON(path.join(dir, 'dom.json.gz'), { recs: col.recs, inter: col.inter, skeleton: col.skeleton, counts: col.counts, docW: col.docW, docH: col.docH, url: col.url, title: col.title, lang: col.lang });
  writeJSON(path.join(dir, 'evidence.json'), col.evidence);
  if (ax) writeGzJSON(path.join(dir, 'ax.json.gz'), { method: ax.method, inter: col.inter, nodes: ax.nodes, axTreeSize: ax.axTreeSize });
  // 6) screenshot
  try {
    const full = col.docH <= CFG.screenshotMaxH;
    await page.screenshot({ path: path.join(dir, 'screenshot.jpg'), type: 'jpeg', quality: CFG.jpegQuality, fullPage: full, timeout: 30000 });
    meta.screenshot_mode = full ? 'fullpage' : 'viewport(doc_h>' + CFG.screenshotMaxH + ')';
  } catch (e) {
    errors.push('screenshot:' + e.message.slice(0, 120));
    try { await page.screenshot({ path: path.join(dir, 'screenshot.jpg'), type: 'jpeg', quality: CFG.jpegQuality, timeout: 15000 }); meta.screenshot_mode = 'viewport(fallback)'; } catch (e2) {}
  }
  meta.capture_ms = Date.now() - t0;
  return col;
}

async function newPage(browser) {
  const ctx = await browser.newContext({ viewport: CFG.viewport });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  const net = trackNetwork(page);
  return { ctx, page, net };
}

// ---- run1 / run2 ----
async function runPlain(browser, site, dir, runName, log) {
  const meta = { run: runName, url_requested: site.url, started_at: new Date().toISOString(), errors: [] };
  const { ctx, page, net } = await newPage(browser);
  try {
    const resp = await openAndSettle(page, site.url, meta);
    await ensureInpage(page);
    const bc = await page.evaluate(() => window.__dsm.blockCheck());
    const st = meta.http_status;
    if (bc.blocked || st === 403 || st === 429 || st === 451 || (st === 503 && bc.reasons.length)) {
      meta.blocked = true; meta.block_reasons = bc.blocked ? bc.reasons : ['http_' + st];
      ensureDir(dir);
      try { await page.screenshot({ path: path.join(dir, 'screenshot.jpg'), type: 'jpeg', quality: CFG.jpegQuality }); } catch (e) {}
      try { fs.writeFileSync(path.join(dir, 'page.html'), await page.content()); } catch (e) {}
      return meta;
    }
    // SPA hosts (GitHub Pages-style 404.html fallback) answer deep links with 404 but render the full app:
    // judged on the captured page (after pre_steps); a real 404 page (short text or a 404 title) stays an error
    if (st && st >= 400 && st !== 404) { meta.http_error = st; }
    if (site.pre_steps) await applyPreSteps(page, site.pre_steps, net, meta);
    await capture(page, dir, meta);
    if (st === 404) {
      const b = meta.block_check || bc;
      if (b.textLen >= 500 && !/404|not found|找不到|不存在/i.test(b.title || '')) meta.spa_fallback_404 = true; else meta.http_error = 404;
    }
    meta.ok = !meta.http_error;
  } finally {
    meta.ended_at = new Date().toISOString();
    writeJSON(path.join(dir, 'meta.json'), meta);
    await ctx.close().catch(() => {});
  }
  return meta;
}

// ---- run3: SPA navigation round trip ----
async function runNav(browser, site, dir, log) {
  const meta = { run: 'run3', url_requested: site.url, started_at: new Date().toISOString(), errors: [] };
  const { ctx, page, net } = await newPage(browser);
  try {
    await openAndSettle(page, site.url, meta);
    if (site.pre_steps) await applyPreSteps(page, site.pre_steps, net, meta);
    const origUrl = page.url();
    meta.orig_url = origUrl;
    // an agent would snapshot first; refs assigned here are what an agent would hold
    let aiBefore = null;
    try { aiBefore = await page.ariaSnapshot({ mode: 'ai', timeout: CFG.ariaTimeout }); } catch (e) { meta.errors.push('aria_ai_before:' + e.message.slice(0, 100)); }
    await ensureInpage(page);
    const marker = 'm' + Math.random().toString(36).slice(2);
    await page.evaluate(m => { window.__dsm_marker = m; }, marker);
    // Try up to 3 candidate links; a click that leaves the URL unchanged (e.g. logo link redirecting
    // back to the same route, or a menu toggle) does not count as a navigation and the next one is tried.
    const tried = [];
    meta.nav_attempts = [];
    let navigated = false;
    for (let attempt = 0; attempt < 3 && !navigated; attempt++) {
      await ensureInpage(page);
      const pick = await page.evaluate(([u, ex]) => window.__dsm.pickNavLink({ relativeTo: u, exclude: ex }), [origUrl, tried]);
      if (attempt === 0) meta.nav_candidates = { eligible: pick.eligible, total: pick.total, skip_reasons: pick.skipReasons, skeleton_roots: pick.skeletonRoots };
      if (!pick.pick) break;
      tried.push(pick.pick.normHref);
      const at = { link: pick.pick };
      meta.nav_attempts.push(at);
      const h = await page.evaluateHandle(() => window.__dsm_navlink);
      try { await h.asElement().click({ timeout: 10000 }); }
      catch (e) { at.result = 'click_failed:' + e.message.split('\n')[0].slice(0, 100); continue; }
      const t0 = Date.now();
      while (Date.now() - t0 < 8000 && page.url() === origUrl) await sleep(150);
      try { await page.waitForLoadState('load', { timeout: 15000 }); } catch (e) {}
      const q1 = await net.quiet(CFG.navQuietTimeout);
      await sleep(CFG.extraWait);
      const alive = await page.evaluate(m => window.__dsm_marker === m, marker).catch(() => false);
      at.url_after = page.url(); at.quiet = q1.reached; at.marker_alive = alive;
      if (!alive) { at.result = 'full_reload'; meta.nav_link = pick.pick; meta.after_nav_url = page.url(); meta.marker_after_nav = false; meta.run3_status = 'not_spa'; return meta; }
      if (page.url() === origUrl) { at.result = 'no_url_change'; continue; }
      at.result = 'navigated'; navigated = true;
      meta.nav_link = pick.pick; meta.after_nav_url = page.url(); meta.after_nav_quiet = q1.reached; meta.marker_after_nav = true;
    }
    if (!navigated) {
      meta.run3_status = !meta.nav_attempts.length ? 'no_nav_link' : meta.nav_attempts.every(a => (a.result || '').startsWith('click_failed')) ? 'nav_click_failed' : 'nav_no_url_change';
      return meta;
    }
    let t0;
    // come back: prefer a skeleton link pointing to the original page, else history.back()
    await ensureInpage(page);
    const back = await page.evaluate(u => window.__dsm.pickBackLink(u), origUrl);
    if (back) {
      meta.back_method = 'click_link'; meta.back_link = back;
      const bh = await page.evaluateHandle(() => window.__dsm_backlink);
      try { await bh.asElement().click({ timeout: 10000 }); }
      catch (e) { meta.errors.push('back_click:' + e.message.split('\n')[0].slice(0, 120)); meta.back_method = 'goBack(after_click_failed)'; await page.goBack({ timeout: 15000 }).catch(() => {}); }
    } else {
      meta.back_method = 'goBack';
      await page.goBack({ timeout: 15000 }).catch(e => meta.errors.push('goBack:' + e.message.slice(0, 100)));
    }
    t0 = Date.now();
    while (Date.now() - t0 < 8000 && page.url() !== origUrl) await sleep(150);
    try { await page.waitForLoadState('load', { timeout: 15000 }); } catch (e) {}
    const q2 = await net.quiet(CFG.navQuietTimeout);
    await sleep(CFG.extraWait);
    meta.after_back_url = page.url();
    meta.after_back_quiet = q2.reached;
    const alive2 = await page.evaluate(m => window.__dsm_marker === m, marker).catch(() => false);
    meta.marker_after_back = alive2;
    if (!alive2) { meta.run3_status = 'not_spa'; return meta; }
    const norm = await page.evaluate(([a, b]) => [window.__dsm ? window.__dsm.normUrl(a) : a, window.__dsm ? window.__dsm.normUrl(b) : b], [origUrl, page.url()]).catch(() => [origUrl, page.url()]);
    meta.back_url_match = norm[0] === norm[1];
    if (!meta.run3_status) meta.run3_status = meta.back_url_match ? 'ok' : 'back_url_mismatch';
    await capture(page, dir, meta, { aiBefore });
    meta.ok = true;
  } catch (e) {
    meta.run3_status = meta.run3_status || 'error';
    meta.errors.push('run3:' + String(e.message || e).split('\n')[0].slice(0, 200));
  } finally {
    meta.ended_at = new Date().toISOString();
    writeJSON(path.join(dir, 'meta.json'), meta);
    await ctx.close().catch(() => {});
  }
  return meta;
}

// ---- whole site ----
export async function measureSite(site, siteDir, log, state) {
  const status = { site_id: site.site_id, url: site.url, group: site.group, started_at: new Date().toISOString(), playwright: PW_VERSION, runs: {}, finished: false, status: 'running' };
  writeJSON(path.join(siteDir, 'status.json'), status);
  let browser;
  try {
    browser = await chromium.launch();
    state.browser = browser;
    status.browser_version = browser.version();
    // run1
    log(`${site.site_id} run1 start`);
    const m1 = await runPlain(browser, site, path.join(siteDir, 'run1'), 'run1', log);
    status.runs.run1 = summarizeMeta(m1);
    if (m1.blocked) { status.status = 'blocked'; status.reason = (m1.block_reasons || []).join('; '); return status; }
    if (m1.http_error) { status.status = 'failed'; status.reason = 'http_' + m1.http_error; return status; }
    if (site.pre_steps && !m1.pre_steps_ok) status.pre_steps_failed = true;
    await sleep(CFG.runGap);
    if (state.aborted) throw new Error('aborted');
    log(`${site.site_id} run2 start`);
    const m2 = await runPlain(browser, site, path.join(siteDir, 'run2'), 'run2', log).catch(e => ({ ok: false, errors: ['run2:' + e.message] }));
    status.runs.run2 = summarizeMeta(m2);
    await sleep(CFG.runGap);
    if (state.aborted) throw new Error('aborted');
    log(`${site.site_id} run3 start`);
    const m3 = await runNav(browser, site, path.join(siteDir, 'run3'), log).catch(e => ({ ok: false, run3_status: 'error', errors: ['run3:' + e.message] }));
    status.runs.run3 = summarizeMeta(m3);
    status.run3_status = m3.run3_status;
    status.status = m2.ok ? 'ok' : 'partial';
  } catch (e) {
    status.status = state.aborted ? 'timeout' : 'failed';
    status.reason = String(e.message || e).split('\n')[0].slice(0, 300);
  } finally {
    status.finished = true;
    status.ended_at = new Date().toISOString();
    status.duration_s = Math.round((Date.parse(status.ended_at) - Date.parse(status.started_at)) / 1000);
    writeJSON(path.join(siteDir, 'status.json'), status);
    if (browser) await browser.close().catch(() => {});
  }
  return status;
}

function summarizeMeta(m) {
  if (!m) return null;
  const keep = ['ok', 'http_status', 'spa_fallback_404', 'networkidle_reached', 'goto_ms', 'networkidle_wait_ms', 'capture_ms', 'screenshot_mode', 'url_final', 'blocked', 'block_reasons', 'pre_steps_ok', 'run3_status', 'back_method', 'errors'];
  return Object.fromEntries(keep.filter(k => m[k] !== undefined).map(k => [k, m[k]]));
}
