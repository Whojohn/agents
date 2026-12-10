#!/usr/bin/env node
// Experiment 2 runner: build each project (vite build), serve dist statically, capture:
//   <proj>-run1, <proj>-run2, <proj>-run3  : same URL, each in a fresh browser context (= full reload)
//   <proj>-extra                            : ?extra=1 (one extra id-using component inserted BEFORE the measured ones)
// Every capture also opens/closes/reopens the dropdown and the submenu (and Radix NavigationMenu) and
// switches to the second tab, then unmounts+remounts the Tabs (toggle button outside the measured region),
// taking a labelled snapshot after each step.
//
//   node exp2-ids/run.mjs [--projects antd,mui]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { capture, launch } from '../capture.mjs';
import { run } from '../lib/proc.mjs';
import { serveStatic } from '../lib/serve-static.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = 5103;
const LOG = path.join(HERE, 'logs', 'run.log');
fs.mkdirSync(path.dirname(LOG), { recursive: true });

export const REGIONS = [
  { name: 'main', selector: '[data-exp-region="main"]' },
  // the inserted extra component (only present with ?extra=1; recorded as "missing" otherwise)
  { name: 'extra', selector: '[data-exp-region="extra"]' },
  // everything rendered directly into <body> outside the app root (portals / teleports)
  { name: 'portals', selector: 'body', exclude: '#root, #app, script, style, noscript, link' },
];

const click = (selector) => ({ do: 'click', selector });
const esc = { do: 'press', key: 'Escape' };
const away = { do: 'mouseAway' };
const DD = 'button:has-text("Actions")';

// open/close action lists per project
export const PROJECTS = {
  'react19-useid': { dd: [click(DD)], ddClose: [click(DD)], sub: [click('button:has-text("Customers")')], subClose: [click('button:has-text("Customers")')], tab: 'button[role=tab]:has-text("Details")' },
  // extra React minors: only used to record the useId FORMAT (same src as react19-useid)
  'react190-useid': { dd: [click(DD)], ddClose: [click(DD)], sub: [click('button:has-text("Customers")')], subClose: [click('button:has-text("Customers")')], tab: 'button[role=tab]:has-text("Details")' },
  'react191-useid': { dd: [click(DD)], ddClose: [click(DD)], sub: [click('button:has-text("Customers")')], subClose: [click('button:has-text("Customers")')], tab: 'button[role=tab]:has-text("Details")' },
  'react192-useid': { dd: [click(DD)], ddClose: [click(DD)], sub: [click('button:has-text("Customers")')], subClose: [click('button:has-text("Customers")')], tab: 'button[role=tab]:has-text("Details")' },
  'react18-useid': { dd: [click(DD)], ddClose: [click(DD)], sub: [click('button:has-text("Customers")')], subClose: [click('button:has-text("Customers")')], tab: 'button[role=tab]:has-text("Details")' },
  mui: { dd: [click(DD)], ddClose: [esc], sub: [click('[data-exp-region=main] >> text=Customers')], subClose: [click('[data-exp-region=main] >> text=Customers')], tab: '[role=tab]:has-text("Details")' },
  radix: {
    dd: [click(DD)], ddClose: [esc, away],
    sub: [click(DD), { do: 'wait', ms: 300 }, click('[role=menuitem]:has-text("More")')], subClose: [esc, { do: 'wait', ms: 200 }, esc, away],
    nav: [click('button:has-text("Products")')], navClose: [esc, away],
    tab: '[role=tab]:has-text("Details")',
  },
  'radix-react18': {
    dd: [click(DD)], ddClose: [esc, away],
    sub: [click(DD), { do: 'wait', ms: 300 }, click('[role=menuitem]:has-text("More")')], subClose: [esc, { do: 'wait', ms: 200 }, esc, away],
    nav: [click('button:has-text("Products")')], navClose: [esc, away],
    tab: '[role=tab]:has-text("Details")',
  },
  'element-plus': { dd: [click(DD)], ddClose: [click(DD), away], sub: [click('[data-exp-region=main] >> text=Customers')], subClose: [click('[data-exp-region=main] >> text=Customers')], tab: '[role=tab]:has-text("Details")' },
  antd: { dd: [click(DD)], ddClose: [click(DD), away], sub: [click('[data-exp-region=main] >> text=Customers')], subClose: [click('[data-exp-region=main] >> text=Customers')], tab: '[role=tab]:has-text("Details")' },
};

export function stepsFor(p) {
  const s = (label) => ({ do: 'snapshot', label, settle: 800 });
  const steps = [
    ...p.dd, s('ddOpen1'), ...p.ddClose, s('ddClosed'), ...p.dd, s('ddOpen2'), ...p.ddClose, { do: 'wait', ms: 400 },
    ...p.sub, s('subOpen1'), ...p.subClose, s('subClosed'), ...p.sub, s('subOpen2'), ...p.subClose, { do: 'wait', ms: 400 },
  ];
  if (p.nav) steps.push(...p.nav, s('navOpen1'), ...p.navClose, s('navClosed'), ...p.nav, s('navOpen2'), ...p.navClose, { do: 'wait', ms: 400 });
  steps.push(click(p.tab), s('tab2'));
  // unmount + remount the measured Tabs (like leaving and re-entering a route) via a toggle outside the region
  steps.push(click('[data-exp-toggle]'), { do: 'wait', ms: 300 }, click('[data-exp-toggle]'), s('tabsRemounted'));
  return steps;
}

async function main() {
  const args = process.argv.slice(2);
  const only = args[0] === '--projects' ? args[1].split(',') : Object.keys(PROJECTS);
  const browser = await launch();
  for (const proj of only) {
    const dir = path.join(HERE, proj);
    const vite = path.join(dir, 'node_modules', 'vite', 'bin', 'vite.js');
    const { ms } = await run('node', [vite, 'build', '--outDir', 'dist', '--emptyOutDir'], { cwd: dir, log: LOG });
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const server = await serveStatic(path.join(dir, 'dist'), PORT);
    try {
      for (const [variant, query] of [['run1', ''], ['run2', ''], ['run3', ''], ['extra', '?extra=1']]) {
        const { out } = await capture({
          browser, url: `http://127.0.0.1:${PORT}/${query}`, exp: 'exp2-ids', variant: `${proj}-${variant}`, regions: REGIONS,
          steps: stepsFor(PROJECTS[proj]), meta: { project: proj, condition: variant, buildMs: ms, dependencies: pkg.dependencies },
        });
        console.log('captured', path.relative(HERE, out));
      }
    } finally { await new Promise((r) => server.close(r)); }
  }
  await browser.close();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(1); });
