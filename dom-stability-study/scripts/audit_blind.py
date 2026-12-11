#!/usr/bin/env python3
"""Make a blind copy of a classifier audit sample: drop classifier labels and category-revealing columns,
re-id rows and shuffle with a fixed seed. The key (blind_id -> classifier category) is written to --key,
which must be kept away from the auditor until labeling is done (then copy it to results/).
Usage: python3 -I scripts/audit_blind.py --sample S.csv --out BLIND.csv --key KEY.csv --seed-key "20261211|audit-blind-r2"
"""
import argparse, csv, random
ap = argparse.ArgumentParser()
ap.add_argument("--sample", required=True); ap.add_argument("--out", required=True)
ap.add_argument("--key", required=True); ap.add_argument("--seed-key", required=True)
a = ap.parse_args()
rows = list(csv.DictReader(open(a.sample, encoding="utf-8")))
random.Random(a.seed_key).shuffle(rows)
ctx = ['token','site_id','tag','elem_id','other_classes_same_element','parent_tag','parent_classes','elem_text','in_skeleton','token_instances_on_site']
with open(a.out, "w", newline="", encoding="utf-8") as f, open(a.key, "w", newline="", encoding="utf-8") as g:
    w, k = csv.writer(f), csv.writer(g)
    w.writerow(['blind_id'] + ctx + ['label', 'confidence', 'note']); k.writerow(['blind_id', 'sample_id', 'category', 'rule'])
    for i, r in enumerate(rows, 1):
        bid = f"T{i:03d}"
        w.writerow([bid] + [r.get(c, "") for c in ctx] + ['', '', ''])
        k.writerow([bid, r['sample_id'], r['category'], r['rule']])
print(f"{len(rows)} rows -> {a.out}; key -> {a.key}")
