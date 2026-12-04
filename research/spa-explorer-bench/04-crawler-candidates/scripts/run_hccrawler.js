// usage: node run_hccrawler.js out.jsonl [allowedDomains,comma,separated]
// headless-chrome-crawler 1.8.0 (Puppeteer 1.20.0) with Chrome 158; options = library defaults except maxDepth (default 1 = start page only)
const HCCrawler = require('/root/bench/src/headless-chrome-crawler/pkg/node_modules/headless-chrome-crawler');
const fs = require('fs');
const out = fs.createWriteStream(process.argv[2]);
(async () => {
  const crawler = await HCCrawler.launch({
    executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--no-sandbox'],
    maxDepth: 10,
    ...(process.argv[3] ? { allowedDomains: process.argv[3].split(',') } : {}),
    cookies: [{ name: 'Admin-Token', value: 'admin-token', domain: '127.0.0.1', path: '/' }],
    evaluatePage: () => ({ has_sidebar: !!document.querySelector('.el-menu'), href: location.href, hash_anchor_count: document.querySelectorAll('a[href^="#/"]').length }),
    onSuccess: r => { out.write(JSON.stringify({ url: r.options.url, response_url: r.response && r.response.url, result: r.result, links: r.links, depth: r.depth }) + '\n'); },
    onError: e => { out.write(JSON.stringify({ error: String(e && e.message || e) }) + '\n'); },
  });
  await crawler.queue('http://127.0.0.1:9530/vue-element-admin/#/dashboard');
  await crawler.onIdle();
  await crawler.close();
  console.log('done');
})().catch(e => { console.error('FATAL', e); process.exit(2); });
