// Counterfactual check: where does the SPA land when Cookie is sent only as an extra HTTP header
// (what crawlergo does via Network.setExtraHTTPHeaders) vs. not at all?
// Usage: node check_header_cookie.js <chrome-path>
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const exe = process.argv[2];
  const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--no-sandbox'] });
  for (const mode of ['extra-header-only', 'no-cookie']) {
    const ctx = await b.newContext(mode === 'extra-header-only' ? { extraHTTPHeaders: { Cookie: 'Admin-Token=admin-token' } } : {});
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:9530/vue-element-admin/#/dashboard');
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => ({ hash: location.hash, cookieHasToken: document.cookie.includes('Admin-Token'),
      sidebarLinks: document.querySelectorAll('.sidebar-container a[href^="#/"]').length }));
    console.log(mode + ' ' + JSON.stringify(r));
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
