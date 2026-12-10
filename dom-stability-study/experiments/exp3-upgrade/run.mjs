#!/usr/bin/env node
// Experiment 3 runner: same menu page rendered by different MAJOR versions of a component library.
// For each project: vite build -> static serve -> capture `<proj>-prod` and `<proj>-prod-run2` (fresh context);
// then vite dev server -> capture `<proj>-dev`. Strictly sequential.
//
//   node exp3-upgrade/run.mjs [--projects antd4,antd5] [--modes prod,dev]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { capture, launch } from '../capture.mjs';
import { run, startServer } from '../lib/proc.mjs';
import { serveStatic } from '../lib/serve-static.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROD_PORT = 5104, DEV_PORT = 5105;
const LOG = path.join(HERE, 'logs', 'run.log');
fs.mkdirSync(path.dirname(LOG), { recursive: true });
export const PROJECTS = ['antd4', 'antd5', 'antd6', 'element-ui', 'element-plus', 'mui7', 'mui9'];
export const REGIONS = ['topnav', 'sidemenu', 'content'].map((n) => ({ name: n, selector: `[data-exp-region="${n}"]` }));

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (i % 2 ? a : [...a, [v.replace(/^--/, ''), arr[i + 1]]]), []));
const projects = args.projects ? args.projects.split(',') : PROJECTS;
const modes = args.modes ? args.modes.split(',') : ['prod', 'dev'];

function installedVersions(dir) {
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const out = {};
  for (const n of [...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.devDependencies || {})]) {
    try { out[n] = JSON.parse(fs.readFileSync(path.join(dir, 'node_modules', n, 'package.json'), 'utf8')).version; } catch { out[n] = '?'; }
  }
  return out;
}

// The initial snapshot can contain hover-state classes because Chromium's pointer starts at (0,0), which lies over
// the first top-nav item (observed: antd4 `ant-menu-item-active`). Analysis therefore uses the `settled` snapshot
// taken after moving the pointer to an empty corner.
const STEPS = [{ do: 'mouseAway' }, { do: 'snapshot', label: 'settled', settle: 800 }];

const browser = await launch();
for (const proj of projects) {
  const dir = path.join(HERE, proj);
  const vite = path.join(dir, 'node_modules', 'vite', 'bin', 'vite.js');
  const versions = installedVersions(dir);
  if (modes.includes('prod')) {
    const { ms } = await run('node', [vite, 'build', '--outDir', 'dist', '--emptyOutDir'], { cwd: dir, log: LOG });
    const server = await serveStatic(path.join(dir, 'dist'), PROD_PORT);
    try {
      for (const v of ['prod', 'prod-run2']) {
        const { out } = await capture({ browser, url: `http://127.0.0.1:${PROD_PORT}/`, exp: 'exp3-upgrade', variant: `${proj}-${v}`, regions: REGIONS, steps: STEPS, meta: { project: proj, mode: 'prod', versions, buildMs: ms } });
        console.log('captured', path.relative(HERE, out));
      }
    } finally { await new Promise((r) => server.close(r)); }
  }
  if (modes.includes('dev')) {
    const srv = await startServer('node', [vite, '--port', String(DEV_PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: dir, port: DEV_PORT, log: LOG });
    try {
      const ctx = await browser.newContext(); const p = await ctx.newPage();
      await p.goto(`http://127.0.0.1:${DEV_PORT}/`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000); await ctx.close();
      const { out } = await capture({ browser, url: `http://127.0.0.1:${DEV_PORT}/`, exp: 'exp3-upgrade', variant: `${proj}-dev`, regions: REGIONS, steps: STEPS, meta: { project: proj, mode: 'dev', versions, serverPid: srv.pid } });
      console.log('captured', path.relative(HERE, out));
    } finally { await srv.stop(); }
  }
}
await browser.close();
