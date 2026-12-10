#!/usr/bin/env node
// Experiment 1 runner: for each scheme and state, apply source edits, build/serve (prod) or start the
// dev server (dev), capture nav regions, and stop the server. Strictly sequential.
//
//   node exp1-build/run.mjs [--schemes css-modules,vue-scoped] [--modes prod,dev,hmr] [--states B0,B1]
//
// Pristine sources are backed up once to $SCRATCH/pristine/<scheme>/src and restored before every state
// and at the end, so the committed src/ always stays at state B0.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCHEMES, STATES } from './states.mjs';
import { capture, launch } from '../capture.mjs';
import { run, startServer } from '../lib/proc.mjs';
import { serveStatic } from '../lib/serve-static.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRATCH = process.env.EXP_SCRATCH || '/tmp/claude-0/s/566364915342/scratchpad/exp';
const PROD_PORT = 5101, DEV_PORT = 5102;
const REGIONS = ['topnav', 'sidemenu', 'content', 'footer'].map((n) => ({ name: n, selector: `[data-exp-region="${n}"]` }));
const LOG = path.join(HERE, 'logs', 'run.log');
fs.mkdirSync(path.dirname(LOG), { recursive: true });

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (i % 2 ? a : [...a, [v.replace(/^--/, ''), arr[i + 1]]]), []));
const schemes = args.schemes ? args.schemes.split(',') : Object.keys(SCHEMES);
const modes = args.modes ? args.modes.split(',') : ['prod', 'dev', 'hmr'];
const states = args.states ? args.states.split(',') : STATES;

const cpDir = (a, b) => { fs.rmSync(b, { recursive: true, force: true }); fs.cpSync(a, b, { recursive: true }); };

function applyEdits(dir, edits) {
  for (const e of edits) {
    if (e.write) { fs.mkdirSync(path.dirname(path.join(dir, e.write)), { recursive: true }); fs.writeFileSync(path.join(dir, e.write), e.content); }
    else if (e.move) { const to = path.join(dir, e.move[1]); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(path.join(dir, e.move[0]), to); }
    else {
      const f = path.join(dir, e.file);
      const src = fs.readFileSync(f, 'utf8');
      const n = src.split(e.find).length - 1;
      if (n !== 1) throw new Error(`${e.file}: expected 1 occurrence of ${JSON.stringify(e.find)}, found ${n}`);
      fs.writeFileSync(f, src.replace(e.find, e.replace));
    }
  }
}

function prepare(scheme, state) {
  const dir = path.join(HERE, 'schemes', scheme);
  const pristine = path.join(SCRATCH, 'pristine', scheme, 'src');
  cpDir(pristine, path.join(dir, 'src'));
  if (state !== 'B0' && state !== 'B0p') applyEdits(dir, SCHEMES[scheme][state]);
  return dir;
}

const listAssets = (d) => (fs.existsSync(d) ? fs.readdirSync(d).sort() : []);

async function main() {
  const browser = await launch();
  for (const scheme of schemes) {
    const dir = path.join(HERE, 'schemes', scheme);
    const pristine = path.join(SCRATCH, 'pristine', scheme, 'src');
    if (!fs.existsSync(pristine)) cpDir(path.join(dir, 'src'), pristine);
    const vite = path.join(dir, 'node_modules', 'vite', 'bin', 'vite.js');
    try {
      if (modes.includes('prod')) {
        for (const state of states) {
          prepare(scheme, state);
          const { ms } = await run('node', [vite, 'build', '--outDir', 'dist', '--emptyOutDir'], { cwd: dir, log: LOG });
          const out = path.join(dir, 'builds', state);
          cpDir(path.join(dir, 'dist'), out);
          const server = await serveStatic(out, PROD_PORT);
          try {
            const { out: f } = await capture({ browser, url: `http://127.0.0.1:${PROD_PORT}/`, exp: 'exp1-build', variant: `${scheme}-prod-${state}`, regions: REGIONS, meta: { scheme, mode: 'prod', state, buildMs: ms, assets: listAssets(path.join(out, 'assets')) } });
            console.log('captured', path.relative(HERE, f));
          } finally { await new Promise((r) => server.close(r)); }
        }
      }
      if (modes.includes('dev')) {
        for (const state of states) {
          prepare(scheme, state);
          const srv = await startServer('node', [vite, '--port', String(DEV_PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: dir, port: DEV_PORT, log: LOG });
          try {
            // warm-up load in a throw-away context so dependency pre-bundling cannot reload the measured page
            const ctx = await browser.newContext(); const p = await ctx.newPage();
            await p.goto(`http://127.0.0.1:${DEV_PORT}/`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500); await ctx.close();
            const { out: f } = await capture({ browser, url: `http://127.0.0.1:${DEV_PORT}/`, exp: 'exp1-build', variant: `${scheme}-dev-${state}`, regions: REGIONS, meta: { scheme, mode: 'dev', state, serverPid: srv.pid } });
            console.log('captured', path.relative(HERE, f));
          } finally { await srv.stop(); }
        }
      }
      if (modes.includes('hmr')) {
        // Edit the nav style (B2 edit) while the dev server and the page stay open; snapshot without reload.
        prepare(scheme, 'B0');
        const srv = await startServer('node', [vite, '--port', String(DEV_PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: dir, port: DEV_PORT, log: LOG });
        try {
          const ctx = await browser.newContext(); const p = await ctx.newPage();
          await p.goto(`http://127.0.0.1:${DEV_PORT}/`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500); await ctx.close();
          let navigations = 0;
          const { out: f } = await capture({
            browser, url: `http://127.0.0.1:${DEV_PORT}/`, exp: 'exp1-build', variant: `${scheme}-dev-hmr`, regions: REGIONS,
            meta: { scheme, mode: 'dev-hmr', note: 'snapshot "hmrB2" taken in the same page after applying the B2 edit on disk (no reload by the script)' },
            steps: [
              { do: 'hook', label: 'markPage' },
              { do: 'hook', label: 'applyB2' },
              { do: 'wait', ms: 2500 },
              { do: 'hook', label: 'checkReload' },
              { do: 'snapshot', label: 'hmrB2' },
              { do: 'hook', label: 'applyB1' },
              { do: 'wait', ms: 2500 },
              { do: 'hook', label: 'checkReload' },
              { do: 'snapshot', label: 'hmrB2B1' },
            ],
            hook: async (page, label) => {
              if (label === 'markPage') await page.evaluate(() => { window.__expMarker = 1; });
              else if (label === 'applyB2') applyEdits(dir, SCHEMES[scheme].B2);
              else if (label === 'applyB1') applyEdits(dir, SCHEMES[scheme].B1);
              else if (label === 'checkReload') { const m = await page.evaluate(() => window.__expMarker); if (m !== 1) navigations++; fs.appendFileSync(LOG, `\n[hmr ${scheme}] marker after edit: ${m} (undefined => full page reload happened)\n`); }
            },
          });
          // record whether a full reload happened
          const j = JSON.parse(fs.readFileSync(f, 'utf8')); j.meta.fullReloadsDetected = navigations; fs.writeFileSync(f, JSON.stringify(j, null, 1));
          console.log('captured', path.relative(HERE, f), 'fullReloadsDetected', navigations);
        } finally { await srv.stop(); }
      }
    } finally {
      cpDir(pristine, path.join(dir, 'src'));
    }
  }
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
