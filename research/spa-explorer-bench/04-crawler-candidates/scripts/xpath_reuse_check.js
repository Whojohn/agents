// Check: can Playwright resolve Crawljax's recorded XPath identifications (upper-case, indexed) as `xpath=` selectors?
// usage: node xpath_reuse_check.js result.json
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const r = JSON.parse(fs.readFileSync(process.argv[2]));
  const ids = [...new Set(r.edges.filter(e => e.id.startsWith('xpath ')).map(e => e.id.slice(6)))];
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1020 } });
  await ctx.addCookies([{ name: 'Admin-Token', value: 'admin-token', url: 'http://127.0.0.1:9530/' }]);
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:9530/vue-element-admin/#/dashboard'); await p.waitForSelector('.el-menu');
  for (const x of ids) {
    const loc = p.locator('xpath=' + x);
    const n = await loc.count();
    const info = n ? await loc.first().evaluate(e => ({ tag: e.tagName, href: e.getAttribute('href'), text: e.innerText.trim().slice(0, 30) })) : null;
    console.log(JSON.stringify({ xpath: x, count: n, info }));
  }
  // click the recorded sidebar xpath for the 2nd menu item and report the resulting URL
  const second = '/HTML[1]/BODY[1]/DIV[3]/DIV[1]/DIV[1]/DIV[1]/DIV[1]/DIV[1]/UL[1]/DIV[2]/A[1]';
  await p.locator('xpath=' + second).click(); await p.waitForTimeout(800);
  console.log(JSON.stringify({ clicked: second, url: p.url() }));
  await b.close();
})();
