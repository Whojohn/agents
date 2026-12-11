// Shared helpers: CSV, gz-JSON IO, seeded RNG, stats, logging.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const SEED = 20261211;

// ---------- CSV ----------
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', i = 0, inQ = false;
  text = text.replace(/^﻿/, '');
  while (i < text.length) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQ = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"') { inQ = true; i++; continue; }
    if (c === ',') { row.push(field); field = ''; i++; continue; }
    if (c === '\r') { i++; continue; }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
    field += c; i++;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const nonEmpty = rows.filter(r => r.some(x => x.trim() !== ''));
  if (!nonEmpty.length) return [];
  const header = nonEmpty[0].map(h => h.trim());
  return nonEmpty.slice(1).map(r => Object.fromEntries(header.map((h, k) => [h, (r[k] ?? '').trim()])));
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(+v.toFixed(6)) : '';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'object') v = JSON.stringify(v);
  v = String(v);
  return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
export function toCSV(rows, columns) {
  columns = columns || [...new Set(rows.flatMap(r => Object.keys(r)))];
  return [columns.join(','), ...rows.map(r => columns.map(c => csvCell(r[c])).join(','))].join('\n') + '\n';
}

// ---------- files ----------
export function ensureDir(d) { fs.mkdirSync(d, { recursive: true }); return d; }
export function writeJSON(f, obj) { ensureDir(path.dirname(f)); fs.writeFileSync(f, JSON.stringify(obj, null, 1)); }
export function readJSON(f, dflt = undefined) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (dflt !== undefined) return dflt; throw e; }
}
export function writeGzJSON(f, obj) { ensureDir(path.dirname(f)); fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(obj))); }
export function readGzJSON(f, dflt = undefined) {
  try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')); } catch (e) { if (dflt !== undefined) return dflt; throw e; }
}
export function exists(f) { try { fs.accessSync(f); return true; } catch { return false; } }

// ---------- seeded RNG (mulberry32 seeded by FNV-1a of a string key) ----------
export function hashStr(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
export function rng(key) {
  let a = hashStr(String(key));
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seededSample(arr, n, key) {
  const r = rng(key);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}

// ---------- stats ----------
export const ratio = (a, b) => (b > 0 ? a / b : null);
export function median(xs) {
  const v = xs.filter(x => x !== null && x !== undefined && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
export function countBy(arr, f) { const m = {}; for (const x of arr) { const k = f(x); m[k] = (m[k] || 0) + 1; } return m; }

export const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- logging ----------
export function makeLogger(file) {
  ensureDir(path.dirname(file));
  return (...args) => {
    const line = `[${new Date().toISOString()}] ` + args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
    fs.appendFileSync(file, line + '\n');
    if (!process.env.MEASURE_QUIET) console.log(line);
  };
}

export function normText(s, max = 80) {
  if (!s) return '';
  s = String(s).replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max) : s;
}
