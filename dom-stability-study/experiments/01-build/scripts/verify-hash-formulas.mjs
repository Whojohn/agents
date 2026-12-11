#!/usr/bin/env node
// Re-computes the scoped identifiers from the SOURCE FILES with the formulas read in each tool's source
// code, and checks them against what Playwright captured in the browser. A match means the formula
// (and therefore the list of hash inputs) is confirmed, not just inferred.
//
//   node scripts/verify-hash-formulas.mjs   -> diffs/hash-formula-verification.{json,md}
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lcssHash } from './lib/lightningcss-hash.mjs';

const EXP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const V = (v, f) => path.join(EXP, 'variants', v, f);
const read = (v, f) => fs.readFileSync(V(v, f), 'utf8');
const cap = (v, mode, b) => JSON.parse(fs.readFileSync(path.join(EXP, 'captures', v, mode, `${b}.json`), 'utf8'));
const patches = async (v) => (await import(pathToFileURL(V(v, 'patches.mjs')).href)).default;
// B0 source of a file (pristine snapshot if present) with an optional patch applied
async function src(v, f, state = 'B0') {
  const pristine = V(v, path.join('.pristine', f));
  let s = fs.existsSync(pristine) ? fs.readFileSync(pristine, 'utf8') : read(v, f);
  if (state !== 'B0') for (const p of (await patches(v))[state].filter((p) => p.file === f)) s = s.replace(p.from, p.to);
  return s;
}
const header = (c) => c.elements.find((e) => e.tag === 'header');
const rows = [];
const check = (variant, mode, build, formula, expected, actualList) =>
  rows.push({ variant, mode, build, formula, expected, match: actualList.includes(expected), actual: actualList });

// 1. postcss-modules@9.1.4 (bundled in vite 8.4.2) generateScopedNameDefault:
//    `_${local}_${stringHash(hashPrefix + css).toString(36).slice(0,5)}_${lineOfFirst(.local)}`
const stringHash = (str) => {
  let h = 5381, i = str.length;
  while (i) h = (h * 33) ^ str.charCodeAt(--i);
  return h >>> 0;
};
const pmDefault = (name, css) => {
  const i = css.indexOf(`.${name}`);
  return `_${name}_${stringHash(css).toString(36).slice(0, 5)}_${css.slice(0, i).split(/[\r\n]/).length}`;
};
for (const b of ['B0', 'B2', 'B3'])
  for (const mode of ['prod', 'dev']) {
    const css = await src('react-cssmodules', 'src/TopNav.module.css', b);
    check('react-cssmodules', mode, b, 'postcss-modules default: _[local]_[stringHash(css file)]_[line]', pmDefault('topnav', css), header(cap('react-cssmodules', mode, b)).classes);
  }

// 2. lightningcss@1.33.0 CSS modules, default pattern `[hash]_[local]`, hash = SipHash13(path relative to projectRoot)
for (const b of ['B0', 'B2', 'B3', 'B0cwd', 'B0reloc'])
  check('react-cssmodules-lightningcss', 'prod', b, 'lightningcss: [hash(relpath from projectRoot)]_[local]', `${lcssHash('src/TopNav.module.css')}_topnav`, header(cap('react-cssmodules-lightningcss', 'prod', b)).classes);

// 2b. custom string generateScopedName -> generic-names@4.0.0 + loader-utils@3.3.1 (both bundled in vite 8.4.2):
//     hash content = hashPrefix + relative(process.cwd(), file) + '\0' + local, [hash:base64:5] (xxhash64).
//     Optional: needs an unbundled copy of generic-names (npm pack generic-names@4.0.0 loader-utils@3.3.1),
//     pointed to by GENERIC_NAMES_NODE_MODULES=<dir containing node_modules>.
if (process.env.GENERIC_NAMES_NODE_MODULES) {
  const { createRequire } = await import('node:module');
  const gen = createRequire(path.join(process.env.GENERIC_NAMES_NODE_MODULES, 'x.js'))('generic-names');
  const root = V('react-cssmodules-pattern', '');
  const file = path.join(root, 'src/TopNav.module.css');
  for (const [b, cwd] of [['B0', root], ['B2', root], ['B3', root], ['B0reloc', root], ['B0cwd', EXP]]) {
    const exp = gen('[name]__[local]___[hash:base64:5]', { context: cwd })('topnav', file);
    check('react-cssmodules-pattern', 'prod', b, `generic-names: [name]__[local]___[hash(relpath from cwd=${path.relative(EXP, cwd) || '.'} + local)]`, exp, header(cap('react-cssmodules-pattern', 'prod', b)).classes);
  }
}

// 3. @vitejs/plugin-vue@6.1.1 createDescriptor: id = sha256(relpath + (isProduction ? source : '')).slice(0,8)
const sha8 = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 8);
for (const b of ['B0', 'B2', 'B3']) {
  const s = await src('vue-scoped', 'src/TopNav.vue', b);
  check('vue-scoped', 'prod', b, 'plugin-vue prod: data-v-sha256(relpath + SFC source)[0:8]', `data-v-${sha8('src/TopNav.vue' + s)}`, Object.keys(header(cap('vue-scoped', 'prod', b)).attrs));
  check('vue-scoped', 'dev', b, 'plugin-vue dev: data-v-sha256(relpath)[0:8]', `data-v-${sha8('src/TopNav.vue')}`, Object.keys(header(cap('vue-scoped', 'dev', b)).attrs));
}

// 4. styled-components@6.7.0 generateId: componentId = 'sc-' + alpha(djb2(SC_VERSION + 'sc' + counter))
const phash = (h, x) => {
  let i = x.length;
  while (i) h = (h * 33) ^ x.charCodeAt(--i);
  return h;
};
const alpha = (code) => {
  const c = (n) => String.fromCharCode(n + (n > 25 ? 39 : 97));
  let name = '', x;
  for (x = Math.abs(code); x > 52; x = (x / 52) | 0) name = c(x % 52) + name;
  return (c(x % 52) + name).replace(/(a)(d)/gi, '$1-$2');
};
const scId = (n) => `sc-${alpha(phash(5381, `6.7.0sc${n}`) >>> 0)}`;
for (const mode of ['prod', 'dev']) {
  check('react-styled', mode, 'B0', 'styled-components componentId, Header = 1st styled() call', scId(1), header(cap('react-styled', mode, 'B0')).classes);
  check('react-styled', mode, 'B3', 'styled-components componentId, Header = 2nd styled() call (Badge inserted before)', scId(2), header(cap('react-styled', mode, 'B3')).classes);
}

// 4b. generated class = alpha(phash(phash(hash(SC_VERSION), componentId) [, stylis.hash=''], css) >>> 0)
const scClass = (componentId, css) => alpha(phash(phash(phash(5381, '6.7.0'), componentId), css) >>> 0);
for (const [b, n] of [['B0', 1], ['B2', 1], ['B3', 2]])
  for (const mode of ['prod', 'dev']) {
    const s = await src('react-styled', 'src/TopNav.jsx', b);
    const css = s.match(/const Header = styled\.header`([\s\S]*?)`;/)[1];
    check('react-styled', mode, b, 'styled-components generated class = alpha(djb2(componentId-seeded, Header css))', scClass(scId(n), css), header(cap('react-styled', mode, b)).classes);
  }

// 5. @emotion/serialize@1.3.3: class = 'css-' + murmur2(serialized style string) (+ labels, none here)
const { default: murmur2 } = await import(pathToFileURL(path.join(EXP, 'node_modules/.pnpm/@emotion+hash@0.9.2/node_modules/@emotion/hash/dist/emotion-hash.esm.js')).href);
for (const b of ['B0', 'B2', 'B3'])
  for (const mode of ['prod', 'dev']) {
    const s = await src('react-emotion', 'src/TopNav.jsx', b);
    const css = s.match(/const Header = styled\.header`([\s\S]*?)`;/)[1];
    check('react-emotion', mode, b, 'emotion: css-murmur2(Header template string)', `css-${murmur2(css)}`, header(cap('react-emotion', mode, b)).classes);
  }

// 6. svelte@5.60.2 default cssHash: 'svelte-' + hash(filename relative to rootDir=process.cwd())
const svHash = (str) => {
  str = str.replace(/\r/g, '');
  let h = 5381, i = str.length;
  while (i--) h = ((h << 5) - h) ^ str.charCodeAt(i);
  return (h >>> 0).toString(36);
};
for (const b of ['B0', 'B2', 'B3'])
  for (const mode of ['prod', 'dev'])
    check('svelte-scoped', mode, b, 'svelte: svelte-hash(filename rel. to cwd)', `svelte-${svHash('src/TopNav.svelte')}`, header(cap('svelte-scoped', mode, b)).classes);
check('svelte-scoped', 'prod', 'B0cwd', 'svelte: svelte-hash(filename rel. to cwd) with cwd = experiments/01-build', `svelte-${svHash('variants/svelte-scoped/src/TopNav.svelte')}`, header(cap('svelte-scoped', 'prod', 'B0cwd')).classes);

const ok = rows.filter((r) => r.match).length;
const out = path.join(EXP, 'diffs', 'hash-formula-verification');
fs.writeFileSync(out + '.json', JSON.stringify({ checks: rows.length, matched: ok, rows }, null, 2));
const md = ['# Hash formula verification', '', `Recomputed from source files vs. captured in the browser: **${ok}/${rows.length} match**.`, '', '| variant | mode | build | formula | expected token | match |', '|---|---|---|---|---|---|'];
for (const r of rows) md.push(`| ${r.variant} | ${r.mode} | ${r.build} | ${r.formula} | \`${r.expected}\` | ${r.match ? 'yes' : '**NO** (' + r.actual.join(' ') + ')'} |`);
fs.writeFileSync(out + '.md', md.join('\n') + '\n');
console.log(`${ok}/${rows.length} match`);
for (const r of rows.filter((r) => !r.match)) console.log('MISMATCH', r);
