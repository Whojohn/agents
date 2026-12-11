#!/usr/bin/env node
// Verify that the AI snapshot taken by this measurement (page.ariaSnapshot({mode:'ai'})) matches what the
// Playwright MCP server returns from browser_snapshot, by driving the MCP server over stdio JSON-RPC.
//
// Server used: the MCP server bundled in the installed playwright-core 1.63 (lib/entry/mcp.js). The npm package
// @playwright/mcp (0.0.87 on 2026-12-11) is a thin CLI around the same playwright-core `tools.decorateMCPCommand`,
// but pins playwright-core 1.66-alpha, which would require installing another Playwright + browser (not allowed here).
//
// Usage: node scripts/measure/mcp_verify.mjs <url> [<url> ...] [--out raw/_pilot/_mcp_verify]
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { refConsistency, parseAiSnapshot } from './lib/metrics.mjs';
import { ensureDir, writeJSON, sleep } from './lib/util.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const coreDir = path.dirname(require.resolve('playwright-core/package.json', { paths: [path.dirname(require.resolve('playwright'))] }));
const MCP_ENTRY = path.join(coreDir, 'lib/entry/mcp.js');
const coreVersion = require(path.join(coreDir, 'package.json')).version;

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const outDir = ensureDir(path.resolve(ROOT, oi >= 0 ? args[oi + 1] : 'raw/_pilot/_mcp_verify'));
const urls = args.filter((a, i) => !a.startsWith('--') && (oi < 0 || i !== oi + 1));

function mcpClient() {
  const proc = spawn(process.execPath, [MCP_ENTRY, '--headless', '--isolated', '--no-sandbox', '--executable-path', chromium.executablePath(), '--viewport-size', '1440x900'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = ''; const pending = new Map(); let id = 0; let stderr = '';
  proc.stdout.on('data', d => {
    buf += d.toString();
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
      if (!line) continue;
      try { const msg = JSON.parse(line); if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } } catch (e) {}
    }
  });
  proc.stderr.on('data', d => { stderr += d.toString(); });
  const send = (method, params) => new Promise((res, rej) => {
    const myId = ++id;
    const t = setTimeout(() => { pending.delete(myId); rej(new Error('timeout ' + method)); }, 120000);
    pending.set(myId, m => { clearTimeout(t); res(m); });
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: myId, method, params }) + '\n');
  });
  const notify = (method, params) => proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  return { proc, send, notify, stderr: () => stderr };
}

function extractYaml(resp) {
  const texts = ((resp.result && resp.result.content) || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
  const m = texts.match(/```yaml\n([\s\S]*?)\n```/);
  return { yaml: m ? m[1] : null, raw: texts };
}

const report = { checked_at: new Date().toISOString(), server: `playwright-core ${coreVersion} lib/entry/mcp.js (built-in Playwright MCP)`, npm_playwright_mcp_latest: null, results: [] };
try { report.npm_playwright_mcp_latest = (await import('node:child_process')).execSync('npm view @playwright/mcp version', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) {}

for (const url of urls) {
  const c = mcpClient();
  const r = { url };
  try {
    const init = await c.send('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'dom-stability-measure', version: '1' } });
    r.server_info = init.result && init.result.serverInfo;
    c.notify('notifications/initialized', {});
    const tools = await c.send('tools/list', {});
    r.has_browser_snapshot = !!(tools.result && tools.result.tools.some(t => t.name === 'browser_snapshot'));
    await c.send('tools/call', { name: 'browser_navigate', arguments: { url } });
    await sleep(8000); // let the page settle (comparable to networkidle + 2s)
    const snap = await c.send('tools/call', { name: 'browser_snapshot', arguments: {} });
    const { yaml, raw } = extractYaml(snap);
    if (!yaml) { r.error = 'no yaml in browser_snapshot response'; r.raw_head = raw.slice(0, 500); }
    // our measurement API on an independent browser
    const b = await chromium.launch();
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    try { await page.waitForLoadState('networkidle', { timeout: 30000 }); } catch (e) {}
    await sleep(2000);
    const ours = await page.ariaSnapshot({ mode: 'ai' });
    await b.close();
    const slug = url.replace(/^https?:\/\//, '').replace(/[^\w]+/g, '_').slice(0, 60);
    if (yaml) fs.writeFileSync(path.join(outDir, slug + '.mcp.yml'), yaml);
    fs.writeFileSync(path.join(outDir, slug + '.api.yml'), ours);
    if (yaml) {
      r.mcp_nodes = parseAiSnapshot(yaml).length; r.api_nodes = parseAiSnapshot(ours).length;
      r.identical_text = yaml.trim() === ours.trim();
      r.ref_consistency = refConsistency(yaml, ours);
    }
  } catch (e) { r.error = String(e.message || e); r.stderr = c.stderr().slice(-500); }
  finally { try { c.proc.kill(); } catch (e) {} }
  report.results.push(r);
  console.log(JSON.stringify(r));
}
writeJSON(path.join(outDir, 'mcp_verify.json'), report);
