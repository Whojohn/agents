// Create a Chrome user-data-dir holding the Admin-Token cookie (browser-side login state), for tools that take a profile.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const dir = process.argv[2];
  const ctx = await chromium.launchPersistentContext(dir, { headless: true, executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--password-store=basic'] });
  await ctx.addCookies([{ name: 'Admin-Token', value: 'admin-token', domain: '127.0.0.1', path: '/', expires: Math.floor(Date.now()/1000) + 86400 * 30 }]);
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:9530/vue-element-admin/#/dashboard');
  await p.waitForTimeout(2000);
  console.log('url after load:', p.url(), 'sidebar:', await p.locator('.el-menu').count());
  await ctx.close();
})();
