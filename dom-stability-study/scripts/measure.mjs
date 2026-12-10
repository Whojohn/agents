#!/usr/bin/env node
// DOM stability study – live-site collector (step 3). ONE script for every site, so all numbers share one method.
// It only COLLECTS raw data; every classification (class/id categories, tech detection, stability) is done by
// scripts/analyze.py from the files written here, so the rules can be changed and re-run without re-crawling.
//
// usage: node scripts/measure.mjs --sites data/sites.csv --out raw [--concurrency 3] [--only slug,slug] [--skip-existing]
//
// Per site:
//   run1: fresh context -> goto -> wait networkidle (<=30s) -> +2s -> capture
//   run2: close, new fresh context, same again -> capture
//   run3: in the run2 context: click one same-site nav link (in the skeleton), then go back (nav link to the start URL
//         if present, else history.back()), wait, capture. Whether a full document load happened is recorded (spa flag).
// Per capture: <run>.html.gz (page.content()), <run>.aria.yml (body ariaSnapshot), <run>.aria_ai.yml (ariaSnapshot
//   mode 'ai' = the snapshot with [ref=eN] that Playwright MCP's browser_snapshot returns), <run>.jpg (viewport
//   screenshot), <run>.json (element records + CDP accessibility names + window-level tech signals + skeleton).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // global install (resolved via NODE_PATH)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => {
  if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return a;
}, []));
const SITES = args.sites || 'data/sites.csv';
const OUT = args.out || 'raw';
const CONC = +(args.concurrency || 3);
const ONLY = args.only ? new Set(String(args.only).split(',')) : null;
const VIEWPORT = { width: 1440, height: 900 };
const SITE_TIMEOUT = 6 * 60 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseCSV(text) {
  const rows = []; let row = []; let f = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [h, ...rest] = rows;
  return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])));
}

// Captures React renderer versions the same way React DevTools does (React calls hook.inject(rendererInternals)).
// Does not touch the DOM.
const INIT_SCRIPT = `(() => { try {
  if (window.__REACT_DEVTOOLS_GLOBAL_HOOK__) return;
  const renderers = new Map(); let id = 0; window.__dsxReact = [];
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { renderers, supportsFiber: true, isDisabled: false,
    inject(r) { id++; renderers.set(id, r); try { window.__dsxReact.push({ version: r.version, pkg: r.rendererPackageName, bundleType: r.bundleType }); } catch (e) {} return id; },
    onScheduleFiberRoot() {}, onCommitFiberRoot() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {},
    sub() { return () => {}; }, on() {}, off() {}, emit() {} };
} catch (e) {} })();`;

const BLOCK_PATTERNS = [/just a moment/i, /attention required/i, /access denied/i, /verify you are (a )?human/i,
  /checking your browser/i, /are you a robot/i, /captcha/i, /pardon our interruption/i, /request unsuccessful/i,
  /^\s*403 forbidden/i, /安全验证/, /验证码/, /人机验证/, /访问被拒绝/, /bot detection/i, /unusual traffic/i];

// --------------------------- in-page collector ---------------------------
// Runs in the page. Walks body + open shadow roots, records every element, finds interactive elements and the
// navigation skeleton, marks elements of interest with data-dsx-i (removed after the CDP accessibility pass).
function pageCollect() {
  const t0 = performance.now();
  const INTER_SEL = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button],[role=link],[role=menuitem],[role=tab],[role=checkbox],[tabindex]:not([tabindex="-1"])';
  const INTER_RULES = [['a[href]', 'a[href]'], ['button', 'button'], ['input:not([type=hidden])', 'input'], ['select', 'select'], ['textarea', 'textarea'],
    ['[role=button]', 'role=button'], ['[role=link]', 'role=link'], ['[role=menuitem]', 'role=menuitem'], ['[role=tab]', 'role=tab'], ['[role=checkbox]', 'role=checkbox'],
    ['[tabindex]:not([tabindex="-1"])', 'tabindex']];
  const els = []; const parent = []; const shadow = [];
  // iterative pre-order walk (parents before children), including open shadow roots
  const stack = [[document.body, -1, false]];
  while (stack.length) {
    const [el, p, sh] = stack.pop();
    const i = els.length; els.push(el); parent.push(p); shadow.push(sh);
    const kids = [];
    if (el.shadowRoot) for (const c of el.shadowRoot.children) kids.push([c, i, true]);
    for (const c of el.children) kids.push([c, i, sh]);
    for (let k = kids.length - 1; k >= 0; k--) stack.push(kids[k]);
  }
  const N = els.length;
  // descendant counts (post-order accumulate; children always after parent in els)
  const ndesc = new Array(N).fill(0);
  for (let i = N - 1; i > 0; i--) if (parent[i] >= 0) ndesc[parent[i]] += 1 + ndesc[i];
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const ownText = (el) => { let s = ''; for (const n of el.childNodes) if (n.nodeType === 3) s += n.nodeValue; return norm(s); };

  const recs = new Array(N);
  const styles = new Array(N);
  const keyFlags = { reactFiber: 0, reactLegacy: 0, reactContainer: 0, vue3: 0, vue3App: 0, vue2: 0, preact: 0, solidDelegated: 0, emberView: 0 };
  let vueVersion = null, vue2Version = null;
  for (let i = 0; i < N; i++) {
    const el = els[i];
    const cs = getComputedStyle(el); styles[i] = cs;
    const r = el.getBoundingClientRect();
    const vis = r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0;
    const rec = { i, p: parent[i], tag: el.tagName.toLowerCase(), sh: shadow[i] ? 1 : 0, nd: ndesc[i], v: vis ? 1 : 0 };
    const id = el.getAttribute('id'); if (id !== null) rec.id = id;
    const cls = el.getAttribute('class'); if (cls !== null && cls.trim()) rec.c = cls.trim().split(/\s+/);
    const at = {};
    for (const a of el.attributes) {
      const n = a.name;
      if (n === 'id' || n === 'class' || n === 'style') continue;
      if (n.startsWith('aria-') || n.startsWith('data-') || n === 'role' || n === 'href' || n === 'type' || n === 'tabindex' || n === 'title' || n === 'alt' || n === 'name' || n === 'placeholder' || n === 'for' || n.startsWith('_ng') || n.startsWith('ng-') || n === 'slot' || n === 'onclick' || n.startsWith('x-') || n.startsWith('hx-') || n.startsWith('q:') || n.startsWith('v-') || n === 's-id' || n === 'is') {
        at[n] = a.value.length > 120 ? a.value.slice(0, 120) + '…' : a.value;
      }
    }
    if (Object.keys(at).length) rec.a = at;
    if (vis) rec.r = [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    if (cs.cursor === 'pointer') rec.cur = 1;
    // framework fingerprints on DOM node own properties
    for (const k of Object.keys(el)) {
      if (k.startsWith('__reactFiber$')) keyFlags.reactFiber++;
      else if (k.startsWith('__reactInternalInstance$')) keyFlags.reactLegacy++;
      else if (k.startsWith('__reactContainer$') || k === '_reactRootContainer') keyFlags.reactContainer++;
      else if (k === '__vueParentComponent' || k === '__vnode') keyFlags.vue3++;
      else if (k === '__vue_app__') { keyFlags.vue3App++; try { vueVersion = el.__vue_app__.version; } catch (e) {} }
      else if (k === '__vue__') { keyFlags.vue2++; try { let c = el.__vue__.constructor; while (c.super) c = c.super; vue2Version = c.version; } catch (e) {} }
      else if (k === '__k' && el.__k && typeof el.__k === 'object' && ('__e' in el.__k || '__v' in el.__k)) keyFlags.preact++;
      else if (k.startsWith('$$') ) keyFlags.solidDelegated++;
    }
    recs[i] = rec;
  }
  // text: normalized textContent (first 80 chars) for small subtrees, own text nodes for big containers
  for (let i = 0; i < N; i++) {
    const el = els[i]; const rec = recs[i];
    let t;
    if (ndesc[i] <= 60) t = norm(el.textContent); else { t = ownText(el); rec.tb = 1; }
    if (rec.tag === 'script' || rec.tag === 'style' || rec.tag === 'noscript') t = '';
    if (t) rec.t = t.length > 80 ? t.slice(0, 80) : t;
  }
  // interactive elements
  const inter = new Set();
  for (let i = 0; i < N; i++) {
    const el = els[i];
    let reason = null;
    for (const [sel, name] of INTER_RULES) { try { if (el.matches(sel)) { reason = name; break; } } catch (e) {} }
    if (reason) { recs[i].ir = reason; inter.add(i); }
  }
  // pseudo buttons: visible div/span whose computed cursor is pointer, where the pointer cursor starts at this
  // element (parent is not pointer), not inside and not containing an interactive element
  for (let i = 0; i < N; i++) {
    const rec = recs[i];
    if (rec.ir || !rec.v || !rec.cur || (rec.tag !== 'div' && rec.tag !== 'span')) continue;
    const p = parent[i];
    if (p >= 0 && recs[p].cur) continue;
    let anc = p, insideInter = false;
    while (anc >= 0) { if (recs[anc].ir) { insideInter = true; break; } anc = parent[anc]; }
    if (insideInter) continue;
    let containsInter = false;
    try { containsInter = !!els[i].querySelector(INTER_SEL); } catch (e) {}
    if (containsInter) continue;
    rec.ir = 'pseudo'; inter.add(i);
  }
  // skeleton
  const SEM = [['nav', (el) => el.tagName === 'NAV'], ['[role=navigation]', (el) => el.getAttribute('role') === 'navigation'],
    ['header', (el) => el.tagName === 'HEADER' && !el.parentElement?.closest('article,aside,main,nav,section')],
    ['[role=banner]', (el) => el.getAttribute('role') === 'banner'], ['aside', (el) => el.tagName === 'ASIDE']];
  const CLS_RE = /(menu|nav|sidebar|layout)/i; const LAYOUT_CONTENT_RE = /layout.*(content|main|body|page|footer)|(content|main|body|page|footer).*layout/i;
  const cands = [];
  for (let i = 0; i < N; i++) {
    const el = els[i]; const rec = recs[i];
    const rules = [];
    for (const [name, fn] of SEM) { try { if (fn(el)) rules.push(name); } catch (e) {} }
    const hits = (rec.c || []).filter((t) => CLS_RE.test(t) && !LAYOUT_CONTENT_RE.test(t));
    if (hits.length) rules.push('class~' + hits[0]);
    if (rules.length) cands.push({ i, rules, semantic: rules.some((r) => !r.startsWith('class~')) });
  }
  const excluded = [];
  const candSet = new Set();
  for (const c of cands) {
    const rec = recs[c.i];
    if (!rec.v) { excluded.push({ i: c.i, reason: 'invisible', rules: c.rules }); continue; }
    if (!c.semantic) { // class-name rule: must be a container that holds (or is) an interactive element
      let hasInter = inter.has(c.i);
      if (!hasInter) { try { hasInter = !!els[c.i].querySelector(INTER_SEL); } catch (e) {} }
      if (!hasInter || ndesc[c.i] < 1) { excluded.push({ i: c.i, reason: 'class-match-without-interactive', rules: c.rules }); continue; }
    }
    // page-wrapper test: covers >50% of the viewport, or contains the main content landmark
    const r = els[c.i].getBoundingClientRect();
    const ix = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)), iy = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    const cover = (ix * iy) / (innerWidth * innerHeight);
    let hasMain = false; try { hasMain = !!els[c.i].querySelector('main,[role=main]'); } catch (e) {}
    if (cover > 0.5 || hasMain) { excluded.push({ i: c.i, reason: `page-wrapper(cover=${cover.toFixed(2)},main=${hasMain})`, rules: c.rules }); continue; }
    candSet.add(c.i);
  }
  const roots = [];
  const rootOf = new Array(N).fill(-1);
  for (let i = 0; i < N; i++) {
    const p = parent[i];
    if (p >= 0 && rootOf[p] >= 0) { rootOf[i] = rootOf[p]; continue; }
    if (candSet.has(i)) { const c = cands.find((x) => x.i === i); rootOf[i] = roots.length; roots.push({ i, rules: c.rules, tag: recs[i].tag, c: (recs[i].c || []).slice(0, 6), nd: ndesc[i], r: recs[i].r }); }
  }
  for (let i = 0; i < N; i++) if (rootOf[i] >= 0) recs[i].sk = rootOf[i];
  // mark elements of interest for the CDP pass
  let marked = 0;
  for (let i = 0; i < N; i++) {
    if (inter.has(i) || rootOf[i] >= 0) { els[i].setAttribute('data-dsx-i', String(i)); marked++; }
  }
  roots.forEach((r, k) => els[r.i].setAttribute('data-dsx-root', String(k)));

  // window-level signals
  const res = performance.getEntriesByType('resource').map((e) => e.name);
  const resCount = (re) => res.filter((u) => re.test(u)).length;
  const scripts = [...document.scripts].map((s) => s.src).filter(Boolean);
  const styleTags = [...document.querySelectorAll('style')];
  const styleAttrs = {};
  for (const s of styleTags) for (const a of s.attributes) { if (a.name === 'type' || a.name === 'media' || a.name === 'nonce') continue; const k = a.name + (a.name === 'data-emotion' || a.name === 'data-styled' || a.name === 'data-rc-order' ? '=' + a.value.split(' ')[0] : ''); styleAttrs[k] = (styleAttrs[k] || 0) + 1; }
  let inlineCss = ''; for (const s of styleTags) { inlineCss += s.textContent.slice(0, 200000); if (inlineCss.length > 2e6) break; }
  let sameOriginRules = 0, twInSheets = 0, sheetErr = 0;
  for (const sh of document.styleSheets) { try { const rl = sh.cssRules; sameOriginRules += rl.length; for (let k = 0; k < Math.min(rl.length, 3000); k++) { if (rl[k].cssText.includes('--tw-')) { twInSheets++; } } } catch (e) { sheetErr++; } }
  const rootCs = getComputedStyle(document.documentElement); const bodyCs = getComputedStyle(document.body);
  const varPrefixes = {};
  for (const cs of [rootCs, bodyCs]) for (let k = 0; k < cs.length; k++) { const n = cs[k]; if (n.startsWith('--')) { const pre = n.split('-').slice(0, 3).join('-'); varPrefixes[pre] = (varPrefixes[pre] || 0) + 1; } }
  const meta = (n) => document.querySelector(`meta[name="${n}"]`)?.getAttribute('content') || null;
  const w = window;
  const sig = {
    react: { fiber: keyFlags.reactFiber, legacy: keyFlags.reactLegacy, container: keyFlags.reactContainer, versions: w.__dsxReact || [] },
    vue: { v3nodes: keyFlags.vue3, v3app: keyFlags.vue3App, v2nodes: keyFlags.vue2, version: vueVersion, v2version: vue2Version, globalVue: !!w.Vue, globalVueVersion: w.Vue?.version || null },
    angular: { ngVersion: document.querySelector('[ng-version]')?.getAttribute('ng-version') || null, ngNodes: document.querySelectorAll('[ng-version]').length },
    svelte: { versions: w.__svelte?.v ? [...w.__svelte.v] : [] },
    preact: { nodes: keyFlags.preact, global: !!w.preact },
    solid: { hy: !!w._$HY, delegated: keyFlags.solidDelegated, dataHk: document.querySelectorAll('[data-hk]').length },
    lit: { html: w.litHtmlVersions || null, element: w.litElementVersions || null },
    jquery: w.jQuery?.fn?.jquery || (w.$?.fn?.jquery) || null,
    htmx: w.htmx?.version || (w.htmx ? 'present' : null), alpine: w.Alpine?.version || (w.Alpine ? 'present' : null),
    next: { nextData: !!document.getElementById('__NEXT_DATA__'), nextF: !!w.__next_f, res: resCount(/\/_next\//), nextRoot: !!document.getElementById('__next') },
    nuxt: { res: resCount(/\/_nuxt\//), nuxtData: !!w.__NUXT__, nuxtRoot: !!document.getElementById('__nuxt'), nuxtDataScript: !!document.getElementById('__NUXT_DATA__') },
    astro: { islands: document.querySelectorAll('astro-island').length, cid: document.querySelectorAll('[data-astro-cid]').length + [...document.querySelectorAll('*')].slice(0, 5000).filter((e) => [...e.attributes].some((a) => a.name.startsWith('data-astro-cid-'))).length, res: resCount(/\/_astro\//) },
    gatsby: !!document.getElementById('___gatsby'), sveltekit: { res: resCount(/\/_app\/immutable\//), data: !!document.querySelector('[data-sveltekit-preload-data],[data-sveltekit-hydrate]') },
    qwik: !!document.querySelector('[q\\:container]'), stencil: document.querySelectorAll('.hydrated').length,
    ember: document.querySelectorAll('.ember-view').length + (w.Ember ? 1000000 : 0),
    generator: meta('generator'), styleAttrs, twInline: (inlineCss.match(/--tw-/g) || []).length, twInSheets, sameOriginRules, sheetErr,
    varPrefixes, bsBlue: rootCs.getPropertyValue('--bs-blue') || null,
    htmlAttrs: Object.fromEntries([...document.documentElement.attributes].map((a) => [a.name, a.value.slice(0, 80)])),
    bodyAttrs: Object.fromEntries([...document.body.attributes].map((a) => [a.name, a.value.slice(0, 80)])),
    resources: res.length, resourceSample: res.slice(0, 400), scripts: scripts.slice(0, 200),
    shadowHosts: els.filter((e) => e.shadowRoot).length,
  };
  return { n: N, elements: recs, skeleton: { roots, excluded: excluded.slice(0, 200), nCands: cands.length }, marked, sig, title: document.title, url: location.href, ms: Math.round(performance.now() - t0) };
}

// --------------------------- CDP accessibility pass ---------------------------
async function axNames(ctx, page) {
  const s = await ctx.newCDPSession(page);
  try {
    const doc = await s.send('DOM.getDocument', { depth: -1, pierce: true });
    const b2i = new Map();
    const walk = (n) => {
      if (n.attributes) { const k = n.attributes.indexOf('data-dsx-i'); if (k >= 0) b2i.set(n.backendNodeId, +n.attributes[k + 1]); }
      for (const c of n.children || []) walk(c);
      for (const c of n.shadowRoots || []) walk(c);
      if (n.templateContent) walk(n.templateContent);
    };
    walk(doc.root);
    const ax = await s.send('Accessibility.getFullAXTree');
    const out = {};
    for (const n of ax.nodes) {
      const i = b2i.get(n.backendDOMNodeId);
      if (i === undefined) continue;
      const srcs = n.name?.sources || [];
      let src = null;
      for (const x of srcs) {
        if (x.superseded) continue;
        const v = x.value?.value;
        if (v !== undefined && v !== null && String(v).trim() !== '') { src = x.type === 'attribute' || x.type === 'placeholder' ? (x.attribute || x.type) : x.type === 'relatedElement' ? (x.attribute || x.nativeSource || 'related') : x.type === 'contents' ? 'contents' : (x.nativeSource || x.type); break; }
      }
      out[i] = { role: n.role?.value ?? null, name: n.name?.value ?? '', src, ig: n.ignored ? 1 : 0 };
    }
    return { ax: out, mapped: b2i.size, axNodes: ax.nodes.length };
  } finally { await s.detach().catch(() => {}); }
}

// --------------------------- capture ---------------------------
async function capture(ctx, page, dir, label, extra) {
  const t0 = Date.now();
  const res = { label, ...extra };
  const html = await page.content();
  fs.writeFileSync(path.join(dir, `${label}.html.gz`), zlib.gzipSync(html));
  res.htmlBytes = html.length;
  try { fs.writeFileSync(path.join(dir, `${label}.aria.yml`), await page.locator('body').ariaSnapshot({ timeout: 30000 })); res.aria = 'ok'; } catch (e) { res.aria = 'error: ' + e.message.split('\n')[0]; }
  try { fs.writeFileSync(path.join(dir, `${label}.aria_ai.yml`), await page.ariaSnapshot({ mode: 'ai', timeout: 30000 })); res.ariaAI = 'ok'; } catch (e) { res.ariaAI = 'error: ' + e.message.split('\n')[0]; }
  try { await page.screenshot({ path: path.join(dir, `${label}.jpg`), type: 'jpeg', quality: 60, timeout: 20000 }); } catch (e) { res.screenshot = 'error: ' + e.message.split('\n')[0]; }
  const data = await page.evaluate(pageCollect);
  const axr = await axNames(ctx, page).catch((e) => ({ ax: {}, error: e.message }));
  // per skeleton-root aria snapshots
  const skAria = [];
  for (let k = 0; k < data.skeleton.roots.length && k < 30; k++) {
    try { skAria.push(await page.locator(`[data-dsx-root="${k}"]`).first().ariaSnapshot({ timeout: 10000 })); } catch (e) { skAria.push(null); }
  }
  await page.evaluate(() => { for (const e of document.querySelectorAll('[data-dsx-i],[data-dsx-root]')) { e.removeAttribute('data-dsx-i'); e.removeAttribute('data-dsx-root'); } }).catch(() => {});
  // shadow-dom marked elements are not reachable by document.querySelectorAll – clean those too
  await page.evaluate(() => { const st = [document.body]; while (st.length) { const e = st.pop(); if (e.removeAttribute) { e.removeAttribute('data-dsx-i'); e.removeAttribute('data-dsx-root'); } if (e.shadowRoot) st.push(...e.shadowRoot.children); st.push(...(e.children || [])); } }).catch(() => {});
  for (const [i, v] of Object.entries(axr.ax)) if (data.elements[i]) data.elements[i].ax = v;
  const out = { ...res, title: data.title, finalUrl: data.url, n: data.n, marked: data.marked, axMapped: axr.mapped, axNodes: axr.axNodes, axError: axr.error || null,
    collectMs: data.ms, sig: data.sig, skeleton: data.skeleton, skeletonAria: skAria, elements: data.elements, captureMs: Date.now() - t0 };
  fs.writeFileSync(path.join(dir, `${label}.json.gz`), zlib.gzipSync(JSON.stringify(out)));
  return { n: data.n, roots: data.skeleton.roots.length, inter: data.elements.filter((e) => e.ir).length, ms: Date.now() - t0 };
}

// in-flight request tracking (per page) so that waits after SPA clicks are real (networkidle load state resolves
// immediately once it has been reached for the document, even if a client-side navigation starts new requests)
function trackRequests(page) {
  const st = { inflight: 0, last: Date.now() };
  page.on('request', () => { st.inflight++; st.last = Date.now(); });
  const done = () => { st.inflight = Math.max(0, st.inflight - 1); st.last = Date.now(); };
  page.on('requestfinished', done); page.on('requestfailed', done);
  page.__dsxNet = st;
}
async function waitQuiet(page, quietMs = 500, maxMs = 30000) {
  const st = page.__dsxNet; const t = Date.now();
  if (!st) return 'untracked';
  // like Playwright's networkidle: no more than 0 requests in flight for quietMs (ignoring long-polling after max)
  while (Date.now() - t < maxMs) {
    if (st.inflight === 0 && Date.now() - st.last >= quietMs) return `quiet ${Date.now() - t}ms`;
    await sleep(100);
  }
  return `quiet TIMEOUT ${maxMs}ms (inflight ${st.inflight})`;
}
async function settle(page, log, tag) {
  const t = Date.now();
  try { await page.waitForLoadState('networkidle', { timeout: 30000 }); log.push(`${tag}: networkidle ${Date.now() - t}ms`); }
  catch (e) { log.push(`${tag}: networkidle TIMEOUT after ${Date.now() - t}ms`); }
  const left = Math.min(15000, Math.max(1000, 30000 - (Date.now() - t)));
  log.push(`${tag}: ${await waitQuiet(page, 500, left)}`);
  await sleep(2000);
}

async function blockCheck(page, status) {
  const info = await page.evaluate(() => ({
    title: document.title, text: (document.body?.innerText || '').slice(0, 3000), textLen: (document.body?.innerText || '').length,
    frames: [...document.querySelectorAll('iframe')].map((f) => f.src).filter((s) => /challenges\.cloudflare|hcaptcha|recaptcha|captcha|geetest|arkoselabs|perimeterx|datadome/i.test(s)),
    cf: !!document.querySelector('#challenge-form,#cf-challenge-running,#challenge-running,.cf-browser-verification,#px-captcha'),
  })).catch((e) => ({ title: '', text: '', textLen: 0, frames: [], cf: false, err: e.message }));
  const reasons = [];
  if (status && status >= 400) reasons.push(`http ${status}`);
  if (info.frames.length) reasons.push('captcha iframe: ' + info.frames[0].slice(0, 80));
  if (info.cf) reasons.push('challenge element');
  const head = info.title + '\n' + info.text.slice(0, 600);
  for (const re of BLOCK_PATTERNS) if (re.test(head) && info.textLen < 3000) { reasons.push('block text: ' + re.source); break; }
  if (info.textLen < 20 && !reasons.length) reasons.push('near-empty page (textLen ' + info.textLen + ')');
  return { blocked: reasons.length > 0, reasons, title: info.title, textLen: info.textLen };
}

const DANGER = /(log ?out|sign ?out|log ?in|sign ?in|sign ?up|register|退出|注销|登录|注册|delete|删除|remove|移除|清空|reset|重置|submit|提交|buy|购买|pay|支付|checkout|subscribe|订阅|download|下载|install|安装|cart|购物车)/i;

async function openPage(browser, site, log) {
  const ctx = await browser.newContext({ viewport: VIEWPORT, locale: 'en-US' });
  await ctx.addInitScript(INIT_SCRIPT);
  const page = await ctx.newPage();
  trackRequests(page);
  page.setDefaultTimeout(30000);
  const target = site.measure_url || site.url;
  let status = null;
  const t = Date.now();
  try {
    const resp = await page.goto(site.login_action === 'click_prefilled' || site.login_action === 'fill_public_and_click' ? site.url : target, { waitUntil: 'domcontentloaded', timeout: 45000 });
    status = resp?.status() ?? null;
    log.push(`goto ${status} ${Date.now() - t}ms`);
  } catch (e) { log.push('goto error: ' + e.message.split('\n')[0]); return { ctx, page, status, gotoError: e.message.split('\n')[0] }; }
  await settle(page, log, 'load');
  if (site.login_action === 'click_prefilled' || site.login_action === 'fill_public_and_click') {
    try {
      if (site.login_action === 'fill_public_and_click' && site.login_fill) {
        for (const [sel, val] of JSON.parse(site.login_fill)) await page.fill(sel, val, { timeout: 10000 });
      }
      await page.click(site.login_selector, { timeout: 15000 });
      log.push('login click ok');
      await settle(page, log, 'after-login');
      if (site.measure_url && page.url() !== site.measure_url) {
        await page.goto(site.measure_url, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch((e) => log.push('goto measure_url error ' + e.message.split('\n')[0]));
        await settle(page, log, 'measure-url');
      }
    } catch (e) { log.push('login error: ' + e.message.split('\n')[0]); }
  }
  return { ctx, page, status };
}

async function chooseNavLink(page) {
  return page.evaluate((dangerSrc) => {
    const danger = new RegExp(dangerSrc, 'i');
    const here = new URL(location.href);
    const roots = [...document.querySelectorAll('[data-dsx-root]')];
    const visible = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && r.top < innerHeight && r.left < innerWidth && r.bottom > 0; };
    const links = [];
    for (const root of roots) for (const a of root.querySelectorAll('a[href]')) links.push(a);
    for (const a of links) {
      const href = a.getAttribute('href') || '';
      if (!href || href === '#' || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
      if (a.target && a.target !== '_self') continue;
      if (a.hasAttribute('download')) continue;
      let u; try { u = new URL(a.href); } catch (e) { continue; }
      if (u.host !== here.host) continue;
      if (u.pathname === here.pathname && u.search === here.search && u.hash === here.hash) continue;
      if (/\.(pdf|zip|png|jpg|dmg|exe|xml|rss)$/i.test(u.pathname)) continue;
      const txt = (a.innerText || a.getAttribute('aria-label') || '').trim();
      if (danger.test(txt) || danger.test(u.pathname)) continue;
      if (!visible(a)) continue;
      a.setAttribute('data-dsx-click', '1');
      return { kind: 'a', href: a.href, text: txt.slice(0, 60) };
    }
    // fallback: menu items without href (admin SPAs)
    for (const root of roots) for (const m of root.querySelectorAll('[role=menuitem],li[class*="menu-item"]')) {
      const txt = (m.innerText || m.getAttribute('aria-label') || m.getAttribute('title') || '').trim();
      if (danger.test(txt) || !visible(m)) continue; // text-less (icon-only, collapsed sidebar) leaf items allowed
      if (m.getAttribute('aria-current') === 'page' || /(is-active|selected|active)/.test(m.className)) continue;
      if (m.getAttribute('aria-haspopup') || m.getAttribute('aria-expanded') !== null) continue;
      m.setAttribute('data-dsx-click', '1');
      return { kind: 'menuitem', href: null, text: txt.slice(0, 60) };
    }
    return null;
  }, DANGER.source);
}

async function doRun3(ctx, page, dir, log) {
  // re-mark skeleton roots (capture() removed markers): reuse collector logic cheaply
  const startUrl = page.url();
  await page.evaluate(pageCollect).catch(() => {});
  const choice = await chooseNavLink(page);
  await page.evaluate(() => { for (const e of document.querySelectorAll('[data-dsx-i]')) e.removeAttribute('data-dsx-i'); }).catch(() => {});
  if (!choice) { await page.evaluate(() => { for (const e of document.querySelectorAll('[data-dsx-root]')) e.removeAttribute('data-dsx-root'); }).catch(() => {}); return { status: 'no-nav-link' }; }
  await page.evaluate(() => { window.__dsxMarker = 'm' + Math.random(); });
  const marker = await page.evaluate(() => window.__dsxMarker);
  let docLoads = 0;
  page.on('load', () => { docLoads++; });
  try {
    await page.click('[data-dsx-click="1"]', { timeout: 10000 });
  } catch (e) { return { status: 'click-failed', choice, error: e.message.split('\n')[0] }; }
  await settle(page, log, 'run3-forward');
  const afterUrl = page.url();
  const survived = await page.evaluate((m) => window.__dsxMarker === m, marker).catch(() => false);
  // go back: prefer a nav link to the start URL, else history.back()
  let backMethod = null;
  try {
    const target = new URL(startUrl);
    const found = await page.evaluate((t) => {
      const want = new URL(t);
      for (const a of document.querySelectorAll('nav a[href], header a[href], aside a[href], [role=navigation] a[href], [class*=menu] a[href], [class*=nav] a[href], [class*=sidebar] a[href]')) {
        try { const u = new URL(a.href); const r = a.getBoundingClientRect(); if (u.host === want.host && u.pathname === want.pathname && u.search === want.search && u.hash === want.hash && r.width > 0 && r.height > 0 && (!a.target || a.target === '_self')) { a.setAttribute('data-dsx-back', '1'); return true; } } catch (e) {}
      }
      return false;
    }, target.href);
    if (afterUrl === startUrl) { backMethod = 'none-needed(url unchanged)'; }
    else if (found) { await page.click('[data-dsx-back="1"]', { timeout: 10000 }); backMethod = 'click-nav-link'; }
    else { await page.goBack({ timeout: 30000 }); backMethod = 'history.back'; }
  } catch (e) { backMethod = 'back-error: ' + e.message.split('\n')[0]; try { await page.goBack({ timeout: 30000 }); } catch (e2) {} }
  await settle(page, log, 'run3-back');
  await page.evaluate(() => { for (const e of document.querySelectorAll('[data-dsx-click],[data-dsx-back],[data-dsx-root]')) { e.removeAttribute('data-dsx-click'); e.removeAttribute('data-dsx-back'); e.removeAttribute('data-dsx-root'); } }).catch(() => {});
  const markerAfterBack = await page.evaluate((m) => window.__dsxMarker === m, marker).catch(() => false);
  const endUrl = page.url();
  const spa = survived && markerAfterBack;
  const cap = await capture(ctx, page, dir, 'run3', { run3: { choice, startUrl, afterUrl, endUrl, backMethod, docLoads, markerSurvivedForward: survived, markerSurvivedBack: markerAfterBack, spa, returnedToStart: endUrl === startUrl } });
  return { status: 'captured', spa, choice, backMethod, endUrl, startUrl, cap };
}

async function measureSite(browser, site) {
  const dir = path.join(OUT, site.slug);
  fs.mkdirSync(dir, { recursive: true });
  const meta = { slug: site.slug, url: site.url, measure_url: site.measure_url || '', started: new Date().toISOString(), runs: {}, playwright: '1.63', viewport: VIEWPORT };
  const write = () => fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 1));
  for (const label of ['run1', 'run2']) {
    const log = [];
    const r = await openPage(browser, site, log);
    try {
      if (r.gotoError) { meta.runs[label] = { status: 'error', error: r.gotoError, log }; if (label === 'run1') { meta.result = 'failed: ' + r.gotoError; write(); return meta; } continue; }
      const bc = await blockCheck(r.page, r.status);
      if (bc.blocked) {
        try { await r.page.screenshot({ path: path.join(dir, `${label}.blocked.jpg`), type: 'jpeg', quality: 60 }); } catch (e) {}
        meta.runs[label] = { status: 'blocked', http: r.status, ...bc, log };
        meta.result = 'skipped: ' + bc.reasons.join('; ');
        write(); return meta; // don't retry or work around
      }
      // login wall: a non-admin sample whose page ends on a login/sign-in URL is not "visible without login" -> skip
      if (!site.login_action && site.group !== 'admin' && /\/(log-?in|sign-?in|auth\/|account\/login)/i.test(new URL(r.page.url()).pathname + new URL(r.page.url()).hash)) {
        try { await r.page.screenshot({ path: path.join(dir, `${label}.loginwall.jpg`), type: 'jpeg', quality: 60 }); } catch (e) {}
        meta.runs[label] = { status: 'blocked', http: r.status, reasons: ['login wall: ' + r.page.url()], log };
        meta.result = 'skipped: login wall'; write(); return meta;
      }
      const cap = await capture(r.ctx, r.page, dir, label, { http: r.status, log });
      meta.runs[label] = { status: 'captured', http: r.status, finalUrl: r.page.url(), log, ...cap };
      if (label === 'run2') {
        try { meta.runs.run3 = await doRun3(r.ctx, r.page, dir, log); } catch (e) { meta.runs.run3 = { status: 'error', error: e.message.split('\n')[0] }; }
      }
    } catch (e) {
      meta.runs[label] = { status: 'error', error: e.message.split('\n')[0], log };
    } finally { await r.ctx.close().catch(() => {}); }
    write();
    if (label === 'run1') await sleep(3000);
  }
  meta.finished = new Date().toISOString();
  meta.result = meta.runs.run1?.status === 'captured' ? 'ok' : 'partial';
  write();
  return meta;
}

async function main() {
  const sites = parseCSV(fs.readFileSync(SITES, 'utf8')).filter((s) => s.slug && (!ONLY || ONLY.has(s.slug)) && !(s.notes || '').includes('无法测量'));
  const todo = sites.filter((s) => !(args['skip-existing'] && fs.existsSync(path.join(OUT, s.slug, 'meta.json')) && JSON.parse(fs.readFileSync(path.join(OUT, s.slug, 'meta.json'))).finished));
  console.error(`sites: ${sites.length}, to do: ${todo.length}, concurrency ${CONC}`);
  const browser = await chromium.launch();
  let idx = 0;
  const worker = async (w) => {
    while (idx < todo.length) {
      const site = todo[idx++];
      const t = Date.now();
      let meta;
      try {
        let timer;
        const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('site timeout')), SITE_TIMEOUT); });
        try { meta = await Promise.race([measureSite(browser, site), timeout]); } finally { clearTimeout(timer); }
      } catch (e) {
        meta = { slug: site.slug, result: 'failed: ' + e.message };
        fs.mkdirSync(path.join(OUT, site.slug), { recursive: true });
        const mp = path.join(OUT, site.slug, 'meta.json');
        const prev = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp)) : {};
        fs.writeFileSync(mp, JSON.stringify({ ...prev, ...meta, finished: new Date().toISOString() }, null, 1));
      }
      console.error(`[w${w}] ${site.slug} -> ${meta.result} (${Math.round((Date.now() - t) / 1000)}s) r3=${meta.runs?.run3?.status || '-'}${meta.runs?.run3?.spa !== undefined ? ' spa=' + meta.runs.run3.spa : ''}`);
      await sleep(3000);
    }
  };
  await Promise.all(Array.from({ length: CONC }, (_, w) => worker(w)));
  await browser.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
