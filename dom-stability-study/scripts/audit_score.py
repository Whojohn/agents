#!/usr/bin/env python3
"""Score the class classifier against the blind audit labels.
Inputs: results/classifier_audit_blind.csv (auditor labels, blind), results/classifier_audit_key.csv (blind_id -> classifier category),
        results/classifier_audit_sample.csv (original sample with context). Outputs: results/classifier_audit.csv, results/classifier_audit_summary.md
Each classifier category was sampled 50 tokens (seed 20261211), so per-category agreement = precision of that category on its sample.
"""
import csv
from collections import Counter, defaultdict
import sys
from pathlib import Path

# optional round suffix, e.g. `_r2` -> classifier_audit_blind_r2.csv / _key_r2.csv / audit_r2.csv / summary_r2.md
SUF = sys.argv[1] if len(sys.argv) > 1 else ""
R = Path(__file__).resolve().parent.parent / "results"
blind = {r["blind_id"]: r for r in csv.DictReader(open(R / f"classifier_audit_blind{SUF}.csv", encoding="utf-8"))}
key = {r["blind_id"]: r for r in csv.DictReader(open(R / f"classifier_audit_key{SUF}.csv", encoding="utf-8"))}
assert blind.keys() == key.keys(), "blind/key id mismatch"
cats = ["hash", "library", "atomic", "semantic"]
rows, conf = [], defaultdict(Counter)
for bid in sorted(blind):
    b, k = blind[bid], key[bid]
    lab = (b["label"] or "").strip()
    rows.append({"blind_id": bid, "sample_id": k["sample_id"], "classifier_category": k["category"], "classifier_rule": k["rule"],
                 "token": b["token"], "site_id": b["site_id"], "audit_label": lab, "audit_confidence": b["confidence"],
                 "agree": int(lab == k["category"]), "audit_note": b["note"]})
    conf[k["category"]][lab] += 1
with open(R / f"classifier_audit{SUF}.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)

def acc(rs):
    return sum(r["agree"] for r in rs), len(rs)

out = [f"# 分类器核查结果（盲审{' '+SUF.strip('_') if SUF else ' r1'}）", "",
       "方法：每个分类器类别用固定种子 20261211 从全部 108 个页面的 class token 中随机抽 50 个（scripts/measure/summarize.mjs --audit）。",
       "main agent 去掉了分类器标签、换了 id、用种子 `20261211|audit-blind` 打乱行序，生成 classifier_audit_blind.csv。",
       "核查员是独立的 AI agent（不是人类），看不到分类器规则和结果，只用类别定义与原始页面判断（见 logs/classifier-audit.md）。",
       "因为是按分类器类别分层抽样，下表每类的「一致率」相当于该类别的**精确率**（被分到这一类的 token 中，核查员同意的比例），不是召回率。", "",
       "| 分类器类别 | n | 一致 | 一致率 | 排除 low 置信度后 一致/n | 核查员给的标签分布 |", "|---|---|---|---|---|---|"]
for c in cats:
    rs = [r for r in rows if r["classifier_category"] == c]
    a, n = acc(rs)
    hi = [r for r in rs if r["audit_confidence"] != "low"]
    ah, nh = acc(hi)
    dist = ", ".join(f"{k or '空'} {v}" for k, v in conf[c].most_common())
    out.append(f"| {c} | {n} | {a} | {a/n:.0%} | {ah}/{nh} ({(ah/nh if nh else 0):.0%}) | {dist} |")
a, n = acc(rows)
hi = [r for r in rows if r["audit_confidence"] != "low"]; ah, nh = acc(hi)
out += [f"| **合计** | {n} | {a} | {a/n:.0%} | {ah}/{nh} ({ah/nh:.0%}) | |", "",
        "## 不一致的 token", "", "| blind_id | token | 站点 | 分类器 | 分类器规则 | 核查员 | 置信度 | 核查员理由 |", "|---|---|---|---|---|---|---|---|"]
for r in rows:
    if not r["agree"]:
        note = r["audit_note"].replace("|", "/")[:160]
        out.append(f"| {r['blind_id']} | `{r['token']}` | {r['site_id']} | {r['classifier_category']} | {r['classifier_rule']} | {r['audit_label']} | {r['audit_confidence']} | {note} |")
(R / f"classifier_audit_summary{SUF}.md").write_text("\n".join(out) + "\n", encoding="utf-8")
print("\n".join(out[:14]))
