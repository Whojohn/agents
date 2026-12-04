const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const ctx = await chromium.launchPersistentContext(process.argv[2], {
    executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--no-sandbox'], headless: true });
  await ctx.addCookies([{ name: 'Admin-Token', value: 'admin-token', domain: '127.0.0.1', path: '/', expires: Math.floor(Date.now()/1000)+86400*30 }]);
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:9530/vue-element-admin/#/dashboard'); await p.waitForTimeout(3000);
  console.log(p.url());
  await ctx.close();
})();
