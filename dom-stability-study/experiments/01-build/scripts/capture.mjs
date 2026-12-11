// Playwright capture of the navigation region (TopNav <header> + SideMenu <aside>).
// Output follows CONVENTIONS.md "实验采集 JSON"; extra fields (component, probes, meta) are additive.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // globally installed Playwright 1.63 (do NOT install locally)

let browserPromise = null;
export function getBrowser() {
  if (!browserPromise) browserPromise = chromium.launch({ headless: true });
  return browserPromise;
}
export async function closeBrowser() {
  if (browserPromise) {
    const b = await browserPromise;
    browserPromise = null;
    await b.close();
  }
}

// Runs in the page. Region roots are located structurally (first <header>, first <aside>),
// never by class, so the locator itself cannot be affected by the class changes we measure.
function collectInPage() {
  const roots = [
    ['TopNav', document.querySelector('header')],
    ['SideMenu', document.querySelector('aside')],
  ];
  const pathOf = (el) => {
    const parts = [];
    let e = el;
    while (e && e !== document.body) {
      const idx = Array.prototype.indexOf.call(e.parentElement.children, e) + 1;
      parts.unshift(`${e.tagName.toLowerCase()}:nth-child(${idx})`);
      e = e.parentElement;
    }
    parts.unshift('body');
    return parts.join('>');
  };
  const ownText = (el) =>
    Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);
  const elements = [];
  const missing = [];
  for (const [component, root] of roots) {
    if (!root) {
      missing.push(component);
      continue;
    }
    for (const el of [root, ...root.querySelectorAll('*')]) {
      const attrs = {};
      for (const a of el.attributes) if (a.name !== 'class' && a.name !== 'id') attrs[a.name] = a.value;
      elements.push({
        path: pathOf(el),
        tag: el.tagName.toLowerCase(),
        id: el.id || null,
        classes: Array.from(el.classList),
        attrs,
        text: ownText(el),
        component,
      });
    }
  }
  const cs = (sel, prop) => {
    const el = document.querySelector(sel);
    return el ? getComputedStyle(el)[prop] : null;
  };
  // Computed-style probes: prove that the B1/B2 patch actually reached the rendered page.
  const probes = {
    'header.backgroundColor': cs('header', 'backgroundColor'),
    'header.paddingLeft': cs('header', 'paddingLeft'),
    'header a[aria-current].color': cs('header a[aria-current]', 'color'),
    'aside.backgroundColor': cs('aside', 'backgroundColor'),
    'aside a[aria-current].backgroundColor': cs('aside a[aria-current]', 'backgroundColor'),
    'footer.backgroundColor': cs('footer', 'backgroundColor'),
  };
  return { elements, missing, probes, styleTagCount: document.querySelectorAll('style').length };
}

// Capture an already-loaded page (used directly by the live-HMR run, and by capture() below).
export async function capturePage(page, { url, variant, mode, build, outDir, meta = {}, consoleErrors = [] }) {
  const data = await page.evaluate(collectInPage);
  if (data.missing.length) throw new Error(`region roots missing: ${data.missing.join(',')}`);
  const html = await page.content();
  const aria = await page.locator('body').ariaSnapshot();
  const out = {
    experiment: '01-build',
    variant,
    mode,
    build,
    region: 'nav',
    captured_at: new Date().toISOString(),
    url,
    elements: data.elements,
    probes: data.probes,
    meta: { ...meta, styleTagCount: data.styleTagCount, consoleErrors: [...consoleErrors] },
  };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${build}.json`), JSON.stringify(out, null, 2));
  fs.writeFileSync(path.join(outDir, `${build}.html`), html);
  fs.writeFileSync(path.join(outDir, `${build}.aria.yml`), aria + '\n');
  return out;
}

export async function readProbes(page) {
  return (await page.evaluate(collectInPage)).probes;
}

// Standard capture: fresh browser context -> goto(networkidle) -> +1s -> collect.
export async function openPage(url) {
  const browser = await getBrowser();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1000);
  return { context, page, consoleErrors };
}

export async function capture(opts) {
  const { context, page, consoleErrors } = await openPage(opts.url);
  try {
    return await capturePage(page, { ...opts, consoleErrors });
  } finally {
    await context.close();
  }
}
