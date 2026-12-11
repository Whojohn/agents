#!/usr/bin/env node
// Reproducibly put a variant's sources into a build state (B0 / B0p / B1 / B2 / B3 ...).
//
//   node scripts/apply-state.mjs <variant> <state>
//
// - Patch definitions live in variants/<variant>/patches.mjs as exact string replacements
//   ({file, from, to}); every `from` must occur exactly once in the pristine (B0) file.
// - Before the first patch, the B0 version of every touched file is snapshotted into
//   variants/<variant>/.pristine/ ; every state is produced as "restore pristine, then apply".
// - B0 and B0p (= B0', the no-change control) have no patches.
// - The current state is written to variants/<variant>/.build-state
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const EXP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

export async function loadPatches(variant) {
  const p = path.join(EXP_DIR, 'variants', variant, 'patches.mjs');
  const mod = await import(pathToFileURL(p).href + `?t=${Date.now()}`);
  return mod.default;
}

export async function applyState(variant, state) {
  const vdir = path.join(EXP_DIR, 'variants', variant);
  const patches = await loadPatches(variant);
  const touched = [...new Set(Object.values(patches).flat().map((p) => p.file))];
  const stateFile = path.join(vdir, '.build-state');
  const cur = fs.existsSync(stateFile) ? fs.readFileSync(stateFile, 'utf8').trim() : 'B0';
  const pristineDir = path.join(vdir, '.pristine');

  // 1. snapshot pristine copies (only allowed while sources are in B0)
  for (const f of touched) {
    const snap = path.join(pristineDir, f);
    if (!fs.existsSync(snap)) {
      if (cur !== 'B0' && cur !== 'B0p') throw new Error(`no pristine snapshot of ${f} and current state is ${cur}`);
      fs.mkdirSync(path.dirname(snap), { recursive: true });
      fs.copyFileSync(path.join(vdir, f), snap);
    }
  }
  // 2. restore pristine -- only rewrite files whose content differs, so that a running dev
  //    server's file watcher sees exactly the files that really change (matters for live HMR).
  const restored = [];
  for (const f of touched) {
    const want = fs.readFileSync(path.join(pristineDir, f), 'utf8');
    const fp = path.join(vdir, f);
    if (fs.readFileSync(fp, 'utf8') !== want) {
      fs.writeFileSync(fp, want);
      restored.push(f);
    }
  }
  // 3. apply patches of the requested state
  const list = state === 'B0' || state === 'B0p' ? [] : patches[state];
  if (!list) throw new Error(`variant ${variant} has no patches for state ${state}`);
  const applied = [];
  for (const p of list) {
    const fp = path.join(vdir, p.file);
    const src = fs.readFileSync(path.join(pristineDir, p.file), 'utf8');
    const n = src.split(p.from).length - 1;
    if (n !== 1) throw new Error(`${variant}/${p.file}: expected exactly 1 occurrence of ${JSON.stringify(p.from)}, found ${n}`);
    const out = src.replace(p.from, p.to);
    if (fs.readFileSync(fp, 'utf8') !== out) fs.writeFileSync(fp, out);
    applied.push({ file: p.file, from: p.from, to: p.to, sha_before: sha(src), sha_after: sha(out) });
  }
  fs.writeFileSync(stateFile, state + '\n');
  // fingerprint of all source files, so captures can prove which sources were served/built
  const srcFiles = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else srcFiles.push(p);
    }
  };
  walk(path.join(vdir, 'src'));
  const fingerprint = Object.fromEntries(
    srcFiles.sort().map((p) => [path.relative(vdir, p), sha(fs.readFileSync(p))]),
  );
  return { variant, state, restored, applied, source_fingerprint: fingerprint };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [variant, state] = process.argv.slice(2);
  if (!variant || !state) {
    console.error('usage: apply-state.mjs <variant> <state>');
    process.exit(2);
  }
  applyState(variant, state)
    .then((r) => console.log(JSON.stringify(r, null, 2)))
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
}
