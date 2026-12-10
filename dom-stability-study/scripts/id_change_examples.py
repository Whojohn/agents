#!/usr/bin/env python3
"""For every analysed site, list id changes between run1/run2 (reload) and run1/run3 (SPA nav+back) on aligned elements,
with the id rule that classified the run1 id. Output: results/id_change_examples.csv"""
import csv, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from analyze import load, align  # noqa
from classify import classify_id

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = [r for r in csv.DictReader(open(os.path.join(ROOT, "results", "site_metrics.csv"))) if r["status"] == "ok"]
out = []
for r in rows:
    r1 = load(r["slug"], "run1")
    for lab, run in (("r1r2", "run2"), ("r1r3", "run3")):
        if lab == "r1r3" and r.get("run3_spa") != "True":
            continue
        rb = load(r["slug"], run)
        if not r1 or not rb:
            continue
        A, B, common = align(r1["elements"], rb["elements"], lambda e: True)
        n = chg = 0; ex = []
        for k in common:
            ia, ib = A[k].get("id") or "", B[k].get("id") or ""
            if not ia and not ib:
                continue
            n += 1
            if ia != ib:
                chg += 1
                if len(ex) < 3:
                    ex.append(f"{ia} -> {ib} [{classify_id(ia)[1] if ia else '-'}] sk={A[k].get('sk') is not None}")
        if chg:
            out.append({"slug": r["slug"], "comparison": lab, "ids_aligned": n, "ids_changed": chg, "examples": " | ".join(ex)})
with open(os.path.join(ROOT, "results", "id_change_examples.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["slug", "comparison", "ids_aligned", "ids_changed", "examples"]); w.writeheader(); w.writerows(out)
for o in out:
    print(o["comparison"], o["slug"], f"{o['ids_changed']}/{o['ids_aligned']}", o["examples"][:230])
