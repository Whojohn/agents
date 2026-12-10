#!/usr/bin/env node
// Prints a markdown table of the exact installed versions (from node_modules) of every direct dependency
// of every experiment project.  Usage: node versions.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const projects = [];
const walk = (d, depth) => {
  if (depth > 3) return;
  for (const n of fs.readdirSync(d)) {
    if (n === 'node_modules' || n.startsWith('.')) continue;
    const p = path.join(d, n);
    if (!fs.statSync(p).isDirectory()) continue;
    if (fs.existsSync(path.join(p, 'package.json'))) projects.push(p); else walk(p, depth + 1);
  }
};
walk(HERE, 0);
let md = '| project | lockfile | exact installed versions (direct deps) |\n|---|---|---|\n';
for (const p of projects.sort()) {
  const pkg = JSON.parse(fs.readFileSync(path.join(p, 'package.json'), 'utf8'));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const v = Object.keys(deps).map((n) => {
    let inst = '?';
    try { inst = JSON.parse(fs.readFileSync(path.join(p, 'node_modules', n, 'package.json'), 'utf8')).version; } catch {}
    return `${n}@${inst}${inst !== deps[n] ? ` (declared ${deps[n]})` : ''}`;
  });
  md += `| ${path.relative(HERE, p)} | ${fs.existsSync(path.join(p, 'package-lock.json')) ? 'package-lock.json' : 'MISSING'} | ${v.join(', ')} |\n`;
}
console.log(md);
