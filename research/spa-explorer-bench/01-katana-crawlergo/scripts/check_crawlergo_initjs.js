// Does crawlergo's TabInitJS (pkg/js/javascript.go lines 8-282, v0.4.4) change how the SPA renders?
// Loads #/dashboard with the cookie in the browser jar, with and without TabInitJS injected,
// and samples sidebar links / hash / recorded addLink calls / page errors over time.
// Usage: node check_crawlergo_initjs.js <chrome-path> <TabInitJS file>
const fs = require('fs');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const [exe, jsFile] = process.argv.slice(2);
  const initJS = fs.readFileSync(jsFile, 'utf8');
  const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox'] });
  for (const mode of ['without-TabInitJS', 'with-TabInitJS']) {
    const ctx = await b.newContext();
    await ctx.addCookies([{ name: 'Admin-Token', value: 'admin-token', domain: '127.0.0.1', path: '/' }]);
    if (mode === 'with-TabInitJS') {
      // stand-ins for the CDP bindings crawlergo adds with Runtime.addBinding("addLink"/"Test")
      await ctx.addInitScript(() => { window.__links = []; window.addLink = (s) => window.__links.push(s); window.Test = () => {}; });
      await ctx.addInitScript(initJS);
    }
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(String(e).slice(0, 160)));
    const t0 = Date.now();
    await p.goto('http://127.0.0.1:9530/vue-element-admin/#/dashboard', { waitUntil: 'load' });
    for (const t of [1000, 3000, 6000]) {
      await p.waitForTimeout(Math.max(0, t - (Date.now() - t0)));
      const r = await p.evaluate(() => ({ hash: location.hash,
        sidebarLinks: document.querySelectorAll('.sidebar-container a[href^="#/"]').length,
        inputs: document.querySelectorAll('input').length,
        recordedLinks: (window.__links || []).map(s => { try { return JSON.parse(s).args[0]; } catch (e) { return s; } }).slice(0, 5) }));
      console.log(`${mode} t=${t}ms ${JSON.stringify(r)}`);
    }
    console.log(`${mode} pageerrors=${JSON.stringify(errors.slice(0, 3))}`);
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
