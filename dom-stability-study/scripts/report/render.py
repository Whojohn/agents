#!/usr/bin/env python3
"""Render report.md (the step-5 deliverable named in CONVENTIONS.md) from scripts/report/report_template.md.in.

Placeholders in the template:
  {{key}}            -> numbers.json[key]            (results/report_tables/numbers.json, written by tables.py)
  {{key|fallback}}   -> numbers.json[key], or `fallback` when the key does not exist (used for audit round 2)
  {{table:name}}     -> contents of results/report_tables/<name>.md
Draft markers `<!-- DRAFT: 待最终数据 -->` are copied through unchanged; they flag class-category numbers that
will change once the classifier is final.

Usage: python3 -I scripts/report/render.py [--strict] [--out report.md]
  --strict  fail if any key is missing (fallbacks still allowed), any DRAFT marker remains,
            or the self-check table (selfcheck.py) has a mismatch
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
TABLES = os.path.join(ROOT, 'results', 'report_tables')
TEMPLATE = os.path.join(HERE, 'report_template.md.in')
DRAFT = '<!-- DRAFT: 待最终数据 -->'

args = sys.argv[1:]
strict = '--strict' in args
out = os.path.join(ROOT, 'report.md')
if '--out' in args:
    out = os.path.abspath(args[args.index('--out') + 1])

N = json.load(open(os.path.join(TABLES, 'numbers.json'), encoding='utf-8'))
src = open(TEMPLATE, encoding='utf-8').read()
missing, fallbacks, tables_used = [], [], []


def sub(m):
    body = m.group(1).strip()
    if body.startswith('table:'):
        name = body[len('table:'):].strip()
        p = os.path.join(TABLES, name + '.md')
        if not os.path.exists(p):
            missing.append(body)
            return f'〔缺表：{name}〕'
        tables_used.append(name)
        return open(p, encoding='utf-8').read().rstrip('\n')
    key, _, fb = body.partition('|')
    key = key.strip()
    if key in N:
        return str(N[key])
    if _:
        fallbacks.append(key)
        return fb
    missing.append(key)
    return f'〔缺数：{key}〕'


text = re.sub(r'\{\{(.+?)\}\}', sub, src)
n_draft = text.count(DRAFT)
n_selfcheck_bad = text.count('**不一致**')  # rows of the self-check table (selfcheck.py) that did not reproduce
with open(out, 'w', encoding='utf-8') as f:
    f.write(text)
print(f'wrote {os.path.relpath(out, ROOT)}: {len(text.splitlines())} lines; tables {len(set(tables_used))}; '
      f'DRAFT markers {n_draft}; fallbacks used {len(fallbacks)}; missing {len(missing)}; self-check mismatches {n_selfcheck_bad}')
if fallbacks:
    print('  fallbacks (key not yet in numbers.json):', ', '.join(sorted(set(fallbacks))))
if missing:
    print('  MISSING:', ', '.join(sorted(set(missing))))
if strict and (missing or n_draft or n_selfcheck_bad):
    sys.exit(1)
if missing:
    sys.exit(2)
