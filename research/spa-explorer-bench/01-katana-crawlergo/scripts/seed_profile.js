// Seed a Chrome user-data-dir with a persistent cookie Admin-Token=admin-token for 127.0.0.1,
// so a crawler that launches Chrome with this profile has the cookie in the browser jar
// (document.cookie), not only as an extra HTTP header.
// Usage: node seed_profile.js <user-data-dir> <chrome-path>
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const [dir, exe] = process.argv.slice(2);
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: exe, headless: true, args: ['--no-sandbox'] });
  await ctx.addCookies([{ name: 'Admin-Token', value: 'admin-token', domain: '127.0.0.1', path: '/',
    expires: Math.floor(Date.now() / 1000) + 30 * 86400 }]);
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:9530/vue-element-admin/');
  await p.waitForTimeout(3000);
  console.log('document.cookie=' + await p.evaluate(() => document.cookie));
  console.log('location.hash=' + await p.evaluate(() => location.hash));
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
