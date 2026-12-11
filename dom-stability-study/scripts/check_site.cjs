#!/usr/bin/env node
// Shared eligibility probe for step 2 site selection. Same criteria for every site-selection agent.
// Usage: node scripts/check_site.cjs <url> [<url> ...]   -> prints one JSON line per URL
// Eligible = HTTP < 400, no anti-bot/captcha page, not a login wall, page rendered real content.
// Default headless Chromium UA, no spoofing. Read-only: loads the page, clicks nothing.
const { chromium } = require('playwright');

const CHALLENGE_TITLE = /just a moment|attention required|access denied|verify you are human|security check|ddos-guard|请稍候|安全验证|人机验证/i;
const CHALLENGE_FRAME = /captcha|hcaptcha|recaptcha|turnstile|challenges\.cloudflare|geetest/i;
const LOGIN_URL = /\/(login|signin|sign-in|auth|sso|passport)(\/|\?|#|$)/i;

async function probe(browser, url) {
  const out = { url, ok: false, status: null, final_url: null, title: null, networkidle: false,
    challenge: false, login_wall: false, text_len: 0, links: 0, password_inputs: 0, reasons: [] };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    out.status = resp ? resp.status() : null;
    try { await page.waitForLoadState('networkidle', { timeout: 30000 }); out.networkidle = true; } catch {}
    await page.waitForTimeout(2000);
    out.final_url = page.url();
    out.title = (await page.title()).slice(0, 200);
    const info = await page.evaluate(() => ({
      text_len: (document.body?.innerText || '').trim().length,
      links: document.querySelectorAll('a[href]').length,
      password_inputs: document.querySelectorAll('input[type=password]').length,
      frames: [...document.querySelectorAll('iframe')].map(f => f.src || '').slice(0, 50),
    }));
    Object.assign(out, { text_len: info.text_len, links: info.links, password_inputs: info.password_inputs });
    if (out.status && out.status >= 400) out.reasons.push(`http_${out.status}`);
    if (CHALLENGE_TITLE.test(out.title) || info.frames.some(s => CHALLENGE_FRAME.test(s))) { out.challenge = true; out.reasons.push('challenge_or_captcha'); }
    if (info.password_inputs > 0 && (LOGIN_URL.test(out.final_url) || info.links < 15)) { out.login_wall = true; out.reasons.push('login_wall'); }
    if (info.text_len < 50) out.reasons.push('almost_empty_page');
    out.ok = out.reasons.length === 0;
  } catch (e) {
    out.reasons.push('load_error:' + String(e.message || e).split('\n')[0].slice(0, 160));
  } finally {
    await ctx.close();
  }
  return out;
}

(async () => {
  const urls = process.argv.slice(2);
  if (!urls.length) { console.error('usage: node scripts/check_site.cjs <url> [...]'); process.exit(1); }
  const browser = await chromium.launch();
  for (const u of urls) {
    console.log(JSON.stringify(await probe(browser, u)));
    if (urls.length > 1) await new Promise(r => setTimeout(r, 3000));
  }
  await browser.close();
})();
