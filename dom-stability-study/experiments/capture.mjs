#!/usr/bin/env node
// Shared DOM capture script for the DOM-locator-stability experiments.
//
// Opens a URL in a FRESH browser context (headless Chromium), waits for network idle + 1 s,
// then for each region dumps every descendant element of the region root:
//   {path (tag:nth-of-type chain relative to region root), depth, tag, text, ownText, id,
//    classList, attrs (all attributes; style replaced by styleLen), styleLen, visible}
// plus region outerHTML and Playwright ariaSnapshot, and a summary of <style>/<link> tags.
// Optional interaction steps can take additional labelled snapshots in the same page.
//
// The region root element itself is NOT dumped (it is the experimenter's wrapper, used only to
// locate the region); only its descendants are.
//
// CLI:
//   node capture.mjs --url http://127.0.0.1:5101/ --exp exp1-build --variant foo \
//        --region topnav='[data-exp-region=topnav]' [--region ...] [--steps steps.json] [--out file]
// Programmatic:
//   import { capture, launch } from './capture.mjs'

import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pw = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));

export async function launch() {
  return pw.chromium.launch({ headless: true });
}

// Runs inside the page.
function dumpRegion({ selector, exclude }) {
  const root = document.querySelector(selector);
  if (!root) return null;
  const SKIP_TEXT = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);
  const textOf = (el) => {
    let s = '';
    const w = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) s += c.nodeValue + ' ';
        else if (c.nodeType === 1 && !SKIP_TEXT.has(c.tagName)) w(c);
      }
    };
    w(el);
    return s.replace(/\s+/g, ' ').trim();
  };
  const ownTextOf = (el) =>
    Array.from(el.childNodes).filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join(' ').replace(/\s+/g, ' ').trim();
  const part = (el) => {
    let i = 1;
    for (let s = el.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === el.tagName) i++;
    return el.tagName.toLowerCase() + ':' + i;
  };
  const out = [];
  const walk = (el, prefix, depth) => {
    for (const ch of el.children) {
      if (exclude && ch.matches(exclude)) continue;
      const p = (prefix ? prefix + '>' : '') + part(ch);
      const attrs = {};
      let styleLen = 0;
      for (const a of ch.attributes) {
        if (a.name === 'style') { styleLen = a.value.length; continue; }
        attrs[a.name] = a.value.length > 300 ? a.value.slice(0, 300) + '…' : a.value;
      }
      out.push({
        path: p,
        depth,
        tag: ch.tagName.toLowerCase(),
        text: SKIP_TEXT.has(ch.tagName) ? '' : textOf(ch).slice(0, 80),
        ownText: SKIP_TEXT.has(ch.tagName) ? '' : ownTextOf(ch).slice(0, 80),
        id: ch.id || null,
        classList: Array.from(ch.classList),
        attrs,
        styleLen,
        visible: typeof ch.checkVisibility === 'function' ? ch.checkVisibility() : null,
      });
      walk(ch, p, depth + 1);
    }
  };
  walk(root, '', 0);
  return { elements: out, outerHTML: root.outerHTML };
}

function headSummary() {
  const styles = Array.from(document.querySelectorAll('style')).map((s) => {
    const attrs = {};
    for (const a of s.attributes) attrs[a.name] = a.value.slice(0, 200);
    return { inHead: !!s.closest('head'), attrs, textLen: (s.textContent || '').length, sheetRules: s.sheet ? s.sheet.cssRules.length : null };
  });
  const links = Array.from(document.querySelectorAll('link[rel=stylesheet]')).map((l) => l.getAttribute('href'));
  const count = (attr) => styles.filter((s) => attr in s.attrs).length;
  const markerNames = {};
  for (const s of styles) for (const k of Object.keys(s.attrs)) markerNames[k] = (markerNames[k] || 0) + 1;
  return {
    styleCount: styles.length,
    styleInHead: styles.filter((s) => s.inHead).length,
    dataStyled: count('data-styled'),
    dataEmotion: styles.filter((s) => 'data-emotion' in s.attrs).map((s) => s.attrs['data-emotion']),
    dataViteDevId: count('data-vite-dev-id'),
    dataCssHash: count('data-css-hash'),
    dataTokenHash: count('data-token-hash'),
    styleAttrNames: markerNames,
    linkStylesheets: links,
    styles,
  };
}

async function snapshot(page, regions) {
  const out = {};
  for (const r of regions) {
    const d = await page.evaluate(dumpRegion, { selector: r.selector, exclude: r.exclude || null });
    let aria = null;
    if (d) {
      try { aria = await page.locator(r.selector).first().ariaSnapshot({ timeout: 5000 }); } catch (e) { aria = 'ERROR: ' + e.message.split('\n')[0]; }
    }
    out[r.name] = d ? { selector: r.selector, exclude: r.exclude || null, elementCount: d.elements.length, elements: d.elements, outerHTML: d.outerHTML, ariaSnapshot: aria } : { selector: r.selector, missing: true };
  }
  return out;
}

export function parseRegion(s) {
  if (typeof s !== 'string') return s;
  const i = s.indexOf('=');
  return { name: s.slice(0, i), selector: s.slice(i + 1) };
}

/**
 * @param {object} o
 * @param {string} o.url
 * @param {string} o.exp       experiment dir name (e.g. exp1-build)
 * @param {string} o.variant   capture name (file name without .json)
 * @param {Array} o.regions    [{name, selector, exclude?}] or ["name=selector"]
 * @param {Array} [o.steps]    [{do:'click'|'hover'|'press'|'wait'|'waitFor'|'snapshot'|'goto', ...}]
 * @param {object} [o.browser] reuse a launched browser (a fresh context is always created)
 * @param {string} [o.out]     output file (default experiments/<exp>/captures/<variant>.json)
 * @param {object} [o.meta]    extra metadata to store
 * @param {Function} [o.hook]  async (page, label) => void, called on {do:'hook'} steps (e.g. edit a file for HMR)
 */
export async function capture(o) {
  const regions = o.regions.map(parseRegion);
  const own = !o.browser;
  const browser = o.browser || (await launch());
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const consoleMsgs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && consoleMsgs.length < 30) consoleMsgs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => consoleMsgs.length < 30 && consoleMsgs.push('pageerror: ' + e.message.slice(0, 300)));
  const t0 = Date.now();
  await page.goto(o.url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1000);
  const result = {
    meta: {
      exp: o.exp, variant: o.variant, url: o.url, finalUrl: page.url(), title: await page.title(),
      capturedAt: new Date().toISOString(), playwright: require('playwright/package.json').version,
      browser: `chromium ${browser.version()}`, ...(o.meta || {}),
    },
    head: null,
    snapshots: {},
  };
  result.head = await page.evaluate(headSummary);
  result.snapshots.initial = { regions: await snapshot(page, regions), head: result.head };
  const stepLog = [];
  for (const s of o.steps || []) {
    stepLog.push(s);
    if (s.do === 'click') await page.locator(s.selector).first().click({ timeout: 10000, ...(s.options || {}) });
    else if (s.do === 'hover') await page.locator(s.selector).first().hover({ timeout: 10000 });
    else if (s.do === 'press') await page.keyboard.press(s.key);
    else if (s.do === 'wait') await page.waitForTimeout(s.ms);
    else if (s.do === 'waitFor') await page.locator(s.selector).first().waitFor({ state: s.state || 'visible', timeout: 10000 });
    else if (s.do === 'mouseAway') await page.mouse.move(5, 790);
    else if (s.do === 'hook') await o.hook(page, s.label);
    else if (s.do === 'snapshot') {
      await page.waitForTimeout(s.settle ?? 600);
      result.snapshots[s.label] = { regions: await snapshot(page, s.regions ? s.regions.map(parseRegion) : regions), head: await page.evaluate(headSummary) };
    } else throw new Error('unknown step ' + JSON.stringify(s));
  }
  result.meta.steps = stepLog;
  result.meta.consoleMessages = consoleMsgs;
  result.meta.durationMs = Date.now() - t0;
  await context.close();
  if (own) await browser.close();
  const out = o.out || path.join(HERE, o.exp, 'captures', `${o.variant}.json`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(result, null, 1));
  return { out, result };
}

// ---- CLI ----
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const o = { regions: [] };
  for (let i = 0; i < args.length; i++) {
    const k = args[i];
    const v = args[++i];
    if (k === '--url') o.url = v;
    else if (k === '--exp') o.exp = v;
    else if (k === '--variant') o.variant = v;
    else if (k === '--region') o.regions.push(v);
    else if (k === '--steps') o.steps = JSON.parse(fs.readFileSync(v, 'utf8'));
    else if (k === '--out') o.out = v;
    else throw new Error('unknown arg ' + k);
  }
  if (!o.url || !o.exp || !o.variant || !o.regions.length) {
    console.error('usage: node capture.mjs --url URL --exp EXP --variant NAME --region name=selector [--steps file.json] [--out file]');
    process.exit(2);
  }
  const { out, result } = await capture(o);
  const counts = Object.fromEntries(Object.entries(result.snapshots.initial.regions).map(([k, v]) => [k, v.elementCount ?? 'missing']));
  console.log(out, JSON.stringify(counts));
}
