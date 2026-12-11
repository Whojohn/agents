#!/usr/bin/env node
// Orchestrates experiment 01-build for one or more variants:
//   prod : for each state in [B0, B0p, B1, B2, ...extra]  -> apply-state, rm dist, `vite build`,
//          hash dist files, `vite preview`, capture (new context, networkidle + 1s), stop preview.
//   dev  : B0  = cold start (node_modules/.vite deleted) `vite` dev server, capture, stop
//          B0p = restart dev server (no source change), capture, stop
//          B1/B2/... = apply-state, start dev server, capture, stop
//   hmr  : (extra) one dev server + ONE persistent page; apply B1 / B2 while it runs, wait for the
//          HMR update to reach the page (computed-style probe), capture the same page without reload.
//
//   controls: (extra, prod) B0cwd = B0 sources built with a different process cwd (`vite build <root>`),
//          B0reloc = B0 sources built from a copy at a different absolute path.
//
// usage: node scripts/run-experiment.mjs [--modes prod,dev,hmr,controls] [variant ...]
// Ports: 5100-5199 only. Variant i uses dev port 5100+2i and preview port 5101+2i.
// Only processes spawned by this script are ever killed (by their own process group).
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { applyState, loadPatches } from './apply-state.mjs';
import { capture, capturePage, openPage, readProbes, closeBrowser } from './capture.mjs';

const EXP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VARIANTS = [
  'react-cssmodules',
  'react-styled',
  'react-emotion',
  'vue-scoped',
  'react-tailwind',
  // extras
  'react-cssmodules-pattern',
  'react-cssmodules-lightningcss',
  'svelte-scoped',
  'vue-scoped-filepath',
];
const LOG_DIR = path.join(EXP_DIR, 'run-logs');
fs.mkdirSync(LOG_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

function portInUse(port) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host: '127.0.0.1' });
    s.once('connect', () => {
      s.destroy();
      resolve(true);
    });
    s.once('error', () => resolve(false));
  });
}

async function waitHttp(url, timeoutMs = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error(`timeout waiting for ${url}`);
}

function viteBin(vdir) {
  return path.join(vdir, 'node_modules', 'vite', 'bin', 'vite.js');
}

async function startServer(variant, kind, port, tag, rootDir) {
  const vdir = rootDir || path.join(EXP_DIR, 'variants', variant);
  if (await portInUse(port)) throw new Error(`port ${port} already in use; refusing to start (will not kill foreign processes)`);
  const args = kind === 'dev' ? [] : ['preview'];
  args.push('--port', String(port), '--strictPort', '--host', '127.0.0.1');
  const logFile = path.join(LOG_DIR, `${variant}.${kind}.${tag}.log`);
  const fd = fs.openSync(logFile, 'w');
  const child = spawn(process.execPath, [viteBin(path.join(EXP_DIR, 'variants', variant)), ...args], {
    cwd: vdir,
    detached: true, // own process group -> we kill exactly this tree
    stdio: ['ignore', fd, fd],
    env: { ...process.env, FORCE_COLOR: '0' },
  });
  fs.closeSync(fd);
  const url = `http://127.0.0.1:${port}/`;
  const exited = new Promise((r) => child.once('exit', r));
  await Promise.race([
    waitHttp(url),
    exited.then(() => {
      throw new Error(`server exited early, see ${logFile}`);
    }),
  ]);
  return {
    url,
    cmd: `vite ${args.join(' ')}`,
    pid: child.pid,
    async stop() {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {}
      const t = await Promise.race([exited.then(() => 'exit'), sleep(10000).then(() => 'timeout')]);
      if (t === 'timeout') {
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch {}
        await exited;
      }
      for (let i = 0; i < 50 && (await portInUse(port)); i++) await sleep(100);
    },
  };
}

function hashDir(dir) {
  const out = {};
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out[path.relative(dir, p)] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    }
  };
  walk(dir);
  return Object.fromEntries(Object.entries(out).sort());
}

// Relocated copy for the B0reloc control (different absolute checkout path, same sources).
// (the recorded run used EXP01_RELOC_DIR=<session scratch dir>/exp01-reloc; copies are deleted after use)
const RELOC_BASE = process.env.EXP01_RELOC_DIR || path.join(os.tmpdir(), 'exp01-reloc');
function relocDir(variant) {
  return path.join(RELOC_BASE, `checkout-${variant}`);
}
function makeRelocatedCopy(variant) {
  const vdir = path.join(EXP_DIR, 'variants', variant);
  const dst = relocDir(variant);
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(vdir)) {
    if (['node_modules', 'dist', '.pristine', '.build-state'].includes(f)) continue;
    fs.cpSync(path.join(vdir, f), path.join(dst, f), { recursive: true });
  }
  fs.symlinkSync(path.join(vdir, 'node_modules'), path.join(dst, 'node_modules'), 'dir');
  return dst;
}

// tag B0cwd: same sources, but `vite build <root>` is invoked from a different cwd (EXP_DIR).
// tag B0reloc: same sources, built from a copy at a different absolute path.
function build(variant, tag) {
  const vdir = path.join(EXP_DIR, 'variants', variant);
  const root = tag === 'B0reloc' ? makeRelocatedCopy(variant) : vdir;
  fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
  const args = tag === 'B0cwd' ? ['build', vdir] : ['build'];
  const cwd = tag === 'B0cwd' ? EXP_DIR : root;
  const r = spawnSync(process.execPath, [viteBin(vdir), ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, FORCE_COLOR: '0' },
  });
  fs.writeFileSync(path.join(LOG_DIR, `${variant}.build.${tag}.log`), `cwd=${cwd}\nargs=${args.join(' ')}\n` + r.stdout + r.stderr);
  if (r.status !== 0) throw new Error(`vite build failed for ${variant} ${tag}: ${r.stderr}`);
  return { root, cwd, files: hashDir(path.join(root, 'dist')) };
}

async function statesFor(variant) {
  const patches = await loadPatches(variant);
  const extra = Object.keys(patches).filter((k) => !['B1', 'B2'].includes(k)).sort();
  return ['B0', 'B0p', 'B1', 'B2', ...extra];
}

async function runProd(variant, idx, { controls = false } = {}) {
  const port = 5101 + 2 * idx;
  const outDir = path.join(EXP_DIR, 'captures', variant, 'prod');
  const manifestFile = path.join(outDir, 'dist-manifests.json');
  const manifests = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};
  const states = controls ? ['B0cwd', 'B0reloc'] : await statesFor(variant);
  for (const state of states) {
    const st = await applyState(variant, state.startsWith('B0') ? 'B0' : state);
    const b = build(variant, state);
    const dist = b.files;
    manifests[state] = dist;
    const srv = await startServer(variant, 'preview', port, state, b.root);
    try {
      const out = await capture({
        url: srv.url,
        variant,
        mode: 'prod',
        build: state,
        outDir,
        meta: { server: srv.cmd, build_root: b.root, build_cwd: b.cwd, applied: st.applied, source_fingerprint: st.source_fingerprint, dist_files: dist },
      });
      log(variant, 'prod', state, 'elements', out.elements.length, 'probes', JSON.stringify(out.probes));
    } finally {
      await srv.stop();
    }
  }
  fs.writeFileSync(manifestFile, JSON.stringify(manifests, null, 2));
  await applyState(variant, 'B0');
  if (controls) fs.rmSync(relocDir(variant), { recursive: true, force: true });
}

async function runDev(variant, idx) {
  const port = 5100 + 2 * idx;
  const vdir = path.join(EXP_DIR, 'variants', variant);
  const outDir = path.join(EXP_DIR, 'captures', variant, 'dev');
  let start = 0;
  for (const state of await statesFor(variant)) {
    const st = await applyState(variant, state);
    if (state === 'B0') fs.rmSync(path.join(vdir, 'node_modules', '.vite'), { recursive: true, force: true });
    const srv = await startServer(variant, 'dev', port, state);
    start++;
    try {
      const out = await capture({
        url: srv.url,
        variant,
        mode: 'dev',
        build: state,
        outDir,
        meta: {
          server: srv.cmd,
          dev_server_start_no: start,
          cold_deps_cache: state === 'B0',
          applied: st.applied,
          source_fingerprint: st.source_fingerprint,
        },
      });
      log(variant, 'dev', state, 'elements', out.elements.length, 'probes', JSON.stringify(out.probes));
    } finally {
      await srv.stop();
    }
  }
  await applyState(variant, 'B0');
}

// Extra: live HMR on a single open page (what a script attached to a running dev page sees).
async function runHmr(variant, idx) {
  const port = 5100 + 2 * idx;
  const outDir = path.join(EXP_DIR, 'captures', variant, 'dev-hmr');
  await applyState(variant, 'B0');
  const srv = await startServer(variant, 'dev', port, 'hmr');
  try {
    const { context, page, consoleErrors } = await openPage(srv.url);
    const navigations = [];
    page.on('framenavigated', (f) => {
      if (f === page.mainFrame()) navigations.push(new Date().toISOString());
    });
    try {
      await capturePage(page, { url: srv.url, variant, mode: 'dev-hmr', build: 'B0', outDir, consoleErrors });
      for (const [state, probeKey] of [
        ['B1', 'footer.backgroundColor'],
        ['B2', 'header.backgroundColor'],
      ]) {
        const before = (await readProbes(page))[probeKey];
        const nav0 = navigations.length;
        const st = await applyState(variant, state);
        let after = before;
        const t0 = Date.now();
        while (Date.now() - t0 < 15000) {
          await sleep(200);
          after = (await readProbes(page))[probeKey];
          if (after !== before) break;
        }
        await page.waitForTimeout(1000);
        const out = await capturePage(page, {
          url: srv.url,
          variant,
          mode: 'dev-hmr',
          build: state,
          outDir,
          consoleErrors,
          meta: {
            server: srv.cmd,
            live_page: true,
            probe_key: probeKey,
            probe_before: before,
            probe_after: after,
            hmr_applied: after !== before,
            full_reloads_during_update: navigations.length - nav0,
            applied: st.applied,
          },
        });
        log(variant, 'dev-hmr', state, 'probe', before, '->', after, 'reloads', navigations.length - nav0, 'elements', out.elements.length);
        // back to B0 before the next independent change
        await applyState(variant, 'B0');
        const t1 = Date.now();
        while (Date.now() - t1 < 15000) {
          await sleep(200);
          if ((await readProbes(page))[probeKey] === before) break;
        }
        await page.waitForTimeout(1000);
      }
    } finally {
      await context.close();
    }
  } finally {
    await srv.stop();
    await applyState(variant, 'B0');
  }
}

async function main() {
  let argv = process.argv.slice(2);
  let modes = ['prod', 'dev'];
  const mi = argv.indexOf('--modes');
  if (mi >= 0) {
    modes = argv[mi + 1].split(',');
    argv.splice(mi, 2);
  }
  const variants = argv.length ? argv : VARIANTS.slice(0, 5);
  try {
    for (const v of variants) {
      const idx = VARIANTS.indexOf(v);
      if (idx < 0) throw new Error(`unknown variant ${v}`);
      if (modes.includes('prod')) await runProd(v, idx);
      if (modes.includes('controls')) await runProd(v, idx, { controls: true });
      if (modes.includes('dev')) await runDev(v, idx);
      if (modes.includes('hmr')) await runHmr(v, idx);
    }
  } finally {
    await closeBrowser();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
