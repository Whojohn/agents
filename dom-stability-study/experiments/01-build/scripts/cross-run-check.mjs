#!/usr/bin/env node
// Cross-run determinism check: compare the element lists (path, tag, id, classes, attrs, text) and the
// prod dist file hashes of two complete capture sets taken in separate orchestrator runs.
//   node scripts/cross-run-check.mjs <captures-dir-A> <captures-dir-B> [out.json]
import fs from 'node:fs';
import path from 'node:path';

const [A, B, out] = process.argv.slice(2);
const norm = (j) => JSON.stringify(j.elements.map(({ path, tag, id, classes, attrs, text }) => ({ path, tag, id, classes, attrs, text })));
const rows = [];
for (const v of fs.readdirSync(A).sort()) {
  for (const mode of ['prod', 'dev', 'dev-hmr']) {
    const da = path.join(A, v, mode);
    const db = path.join(B, v, mode);
    if (!fs.existsSync(da) || !fs.existsSync(db)) continue;
    for (const f of fs.readdirSync(da).filter((f) => /^B\w+\.json$/.test(f)).sort()) {
      if (!fs.existsSync(path.join(db, f))) continue;
      const ja = JSON.parse(fs.readFileSync(path.join(da, f), 'utf8'));
      const jb = JSON.parse(fs.readFileSync(path.join(db, f), 'utf8'));
      if (ja.captured_at === jb.captured_at) continue; // same capture file, not an independent re-run
      rows.push({ variant: v, mode, build: f.replace('.json', ''), identical_elements: norm(ja) === norm(jb), captured_at: [ja.captured_at, jb.captured_at] });
    }
    const ma = path.join(da, 'dist-manifests.json');
    const mb = path.join(db, 'dist-manifests.json');
    if (fs.existsSync(ma) && fs.existsSync(mb)) {
      const xa = JSON.parse(fs.readFileSync(ma, 'utf8'));
      const xb = JSON.parse(fs.readFileSync(mb, 'utf8'));
      const rebuilt = new Set(rows.filter((r) => r.variant === v && r.mode === mode).map((r) => r.build));
      for (const k of Object.keys(xa).filter((k) => k in xb && rebuilt.has(k)))
        rows.push({ variant: v, mode, build: k, identical_dist_files: JSON.stringify(xa[k]) === JSON.stringify(xb[k]) });
    }
  }
}
const bad = rows.filter((r) => r.identical_elements === false || r.identical_dist_files === false);
const summary = { compared: rows.length, mismatches: bad.length, mismatch_rows: bad };
console.log(JSON.stringify(summary, null, 2));
if (out) fs.writeFileSync(out, JSON.stringify({ A: path.basename(A), B: path.basename(B), ...summary, rows }, null, 2));
