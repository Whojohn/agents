#!/usr/bin/env python3
"""Class-classifier audit helper.

  python3 scripts/audit.py blind   -> results/audit/class_audit_blind.csv (no predicted category / rule; rows shuffled)
  python3 scripts/audit.py score   -> reads results/audit/class_audit_reviewer.csv (audit_id,reviewer_category,reviewer_note)
                                      writes results/audit/class_audit_scored.csv and results/audit/accuracy.md
"""
import csv, os, random, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, "results", "audit")
CATS = ("generated", "library", "atomic", "semantic")


def blind():
    rows = list(csv.DictReader(open(os.path.join(A, "class_audit_sample.csv"))))
    random.Random(42).shuffle(rows)
    with open(os.path.join(A, "class_audit_blind.csv"), "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["audit_id", "token", "site", "tag", "element_classes", "libs_detected", "in_skeleton"])
        for r in rows:
            w.writerow([r["audit_id"], r["token"], r["site"], r["tag"], r["element_classes"], r["libs_detected"], r["in_skeleton"]])
    print(f"blind file: {len(rows)} rows")


def score():
    key = {r["audit_id"]: r for r in csv.DictReader(open(os.path.join(A, "class_audit_sample.csv")))}
    rev = {r["audit_id"]: r for r in csv.DictReader(open(os.path.join(A, "class_audit_reviewer.csv")))}
    conf = defaultdict(Counter)
    out = []
    for aid, k in key.items():
        r = rev.get(aid)
        rc = (r or {}).get("reviewer_category", "").strip().lower() or "missing"
        conf[k["predicted_category"]][rc] += 1
        out.append({**k, "reviewer_category": rc, "reviewer_note": (r or {}).get("reviewer_note", ""), "agree": rc == k["predicted_category"]})
    with open(os.path.join(A, "class_audit_scored.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(out[0].keys())); w.writeheader(); w.writerows(out)
    lines = ["# class 分类器抽样核查结果（由 scripts/audit.py score 生成）\n",
             "复核者是一个 LLM 子 agent，不是人工。它在盲表上逐个判定 token 类别（看不到分类器的结果和规则），然后与分类器对比。",
             "精确率 = 被分类器判为该类的 token 中，复核者也判为该类的比例。\n",
             "| 分类器判为 | n | 复核一致 | 精确率 | 复核者判为（分布） |", "|---|---|---|---|---|"]
    tot = agree = 0
    for c in CATS:
        n = sum(conf[c].values()); a = conf[c][c]; tot += n; agree += a
        lines.append(f"| {c} | {n} | {a} | {100 * a / n:.0f}% | " + ", ".join(f"{k} {v}" for k, v in conf[c].most_common()) + " |")
    lines.append(f"| 合计 | {tot} | {agree} | {100 * agree / tot:.0f}% | |")
    # reviewer-side recall within the sample (biased: sample is stratified by predicted class)
    lines.append("\n不一致样例：\n")
    lines.append("| audit_id | token | site | 分类器 | 规则 | 复核者 | 复核说明 |\n|---|---|---|---|---|---|---|")
    for o in out:
        if not o["agree"]:
            lines.append(f"| {o['audit_id']} | `{o['token']}` | {o['site']} | {o['predicted_category']} | {o['rule']} | {o['reviewer_category']} | {o['reviewer_note'][:120]} |")
    open(os.path.join(A, "accuracy.md"), "w").write("\n".join(lines) + "\n")
    print("\n".join(lines[:12]))


if __name__ == "__main__":
    {"blind": blind, "score": score}[sys.argv[1]]()
