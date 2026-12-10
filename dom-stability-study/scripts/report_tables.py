#!/usr/bin/env python3
"""Build the numeric tables quoted in report.md straight from the result files, so no number in the report is
typed by hand. Output: results/report_tables.md (markdown) and results/report_numbers.json (key figures).

usage: python3 scripts/report_tables.py
"""
import csv
import json
import os
import statistics
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "results")
DATA = os.path.join(ROOT, "data")

rows = list(csv.DictReader(open(os.path.join(RES, "site_metrics.csv"))))
ok = [r for r in rows if r.get("status") == "ok"]
GROUPS = [("全部", ok), ("官网/文档", [r for r in ok if r["group"] == "official"]),
          ("生产站", [r for r in ok if r["group"] == "production"]), ("后台模板", [r for r in ok if r["group"] == "admin"]),
          ("非后台(官网+生产)", [r for r in ok if r["group"] != "admin"])]
out = []
nums = {}


def f(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def vals(rs, m, spa_only=False):
    v = []
    for r in rs:
        if spa_only and r.get("run3_spa") != "True":
            continue
        x = f(r.get(m))
        if x is not None:
            v.append(x)
    return v


def med(rs, m, spa_only=False):
    v = vals(rs, m, spa_only)
    if not v:
        return "–"
    return f"{statistics.median(v):.1f}（{min(v):.0f}–{max(v):.0f}，n={len(v)}）"


def pooled(rs, pct_col, n_col):
    num = den = 0.0
    for r in rs:
        p, n = f(r.get(pct_col)), f(r.get(n_col))
        if p is None or not n:
            continue
        num += p * n / 100; den += n
    return (round(100 * num / den, 1), int(den)) if den else (None, 0)


def table(hdr, body):
    s = "| " + " | ".join(hdr) + " |\n|" + "---|" * len(hdr) + "\n"
    for b in body:
        s += "| " + " | ".join(str(x) for x in b) + " |\n"
    return s


def H(t):
    out.append(f"\n## {t}\n")


# ---------------------------------------------------------------- 0. sample status
H("T0 样本与采集状态")
sites = list(csv.DictReader(open(os.path.join(DATA, "sites.csv"))))
st = Counter()
for r in rows:
    s = r.get("status") or "(empty)"
    st[(r["group"], "ok" if s == "ok" else ("not-run" if s == "not-run" else "skipped/failed"))] += 1
body = []
for g in ("official", "production", "admin"):
    body.append([g, st[(g, "ok")], st[(g, "skipped/failed")], st[(g, "not-run")], sum(v for k, v in st.items() if k[0] == g)])
out.append(table(["group", "ok", "skipped/failed", "not-run", "rows"], body))
nums["n_ok"] = len(ok); nums["n_ok_by_group"] = {g: st[(g, "ok")] for g in ("official", "production", "admin")}
nums["n_rows"] = len(rows)
out.append("\n跳过/失败原因（不绕过，原样记录）：\n")
reasons = [(r["slug"], r["url"], r.get("status")) for r in rows if r.get("status") not in ("ok",)]
out.append(table(["slug", "url", "status"], reasons))
# official sites that could not be measured
out.append("\n每个技术实际测到的站点数（按抽样时的预期技术 tech 列；ok 才计）：\n")
bt = defaultdict(lambda: Counter())
for r in rows:
    bt[(r["category"], r["tech"])][r["group"]] += (r.get("status") == "ok")
body = [[c, t, v["official"], v["production"], v["official"] + v["production"]] for (c, t), v in sorted(bt.items()) if c in ("A", "B", "C")]
out.append(table(["cat", "tech", "官网 ok", "生产站 ok", "合计"], body))

# ---------------------------------------------------------------- expected vs detected
H("T1 运行时检测 vs 预期技术")
mm = Counter(r.get("expected_match", "").split("(")[0] for r in ok)
out.append(table(["expected_match", "n"], sorted(mm.items())))
out.append("\n不一致的站点：\n")
out.append(table(["slug", "预期", "检测到 framework", "meta", "css", "ui", "结果"],
                 [[r["slug"], r["tech"], r["det_framework"], r["det_meta"], r["det_css"], r["det_ui"], r["expected_match"]]
                  for r in ok if r.get("expected_match", "").startswith("no")]))
nums["expected_match"] = dict(mm)

# ---------------------------------------------------------------- 3. class / id composition
H("T2 class token 构成（按 token 出现次数；每站一个百分比，下表给各站中位数（最小–最大，n=站数））")
cats = [("generated", "哈希/生成"), ("library", "库前缀"), ("atomic", "原子/工具类"), ("semantic", "语义/其他")]
for scope, pre in (("整页", "page_class"), ("骨架区", "sk_class")):
    body = []
    for gname, rs in GROUPS:
        line = [gname]
        for c, _ in cats:
            line.append(med(rs, f"{pre}_pct_{c}"))
        body.append(line)
    out.append(f"\n**{scope}**（中位数）\n\n" + table(["组"] + [lab for _, lab in cats], body))
    body = []
    for gname, rs in GROUPS:
        line = [gname]
        for c, _ in cats:
            p, n = pooled(rs, f"{pre}_pct_{c}", f"{pre}_n_tokens")
            line.append(f"{p}" if p is not None else "–")
        line.append(int(sum(f(r.get(f"{pre}_n_tokens")) or 0 for r in rs)))
        body.append(line)
    out.append(f"\n**{scope}**（合并所有站的 token 后的占比，%）\n\n" + table(["组"] + [lab for _, lab in cats] + ["token 总数"], body))
    nums[f"{pre}_pooled"] = {g: {c: pooled(rs, f"{pre}_pct_{c}", f"{pre}_n_tokens")[0] for c, _ in cats} for g, rs in GROUPS}

# sites where generated dominates
dom = Counter()
for r in ok:
    shares = {c: f(r.get(f"page_class_pct_{c}")) or 0 for c, _ in cats}
    dom[max(shares, key=shares.get)] += 1
out.append("\n每站整页 class 中占比最高的类别（站数）：" + "，".join(f"{k} {v}" for k, v in dom.most_common()) + f"（n={len(ok)}）\n")
nums["dominant_class_cat"] = dict(dom)
for c, _ in cats:
    for thr in (50,):
        k = sum(1 for r in ok if (f(r.get(f"page_class_pct_{c}")) or 0) >= thr)
        nums[f"sites_page_{c}_ge{thr}"] = k
out.append("整页某类占比 ≥50% 的站数：" + "，".join(f"{c} {nums[f'sites_page_{c}_ge50']}" for c, _ in cats) + f"（n={len(ok)}）\n")

H("T3 按检测到的技术分组：整页 class 构成中位数（只列 n≥2 的组）")
bt_rows = list(csv.DictReader(open(os.path.join(RES, "by_tech.csv"))))
body = []
for r in bt_rows:
    if r["group_type"] in ("framework", "meta", "css", "ui") and int(r["n_sites"]) >= 2:
        body.append([r["group_type"], r["group"], r["n_sites"]] + [r[f"page_class_pct_{c}__median"] for c, _ in cats] +
                    [r["sk_class_pct_generated__median"], r["page_id_pct_auto__median"], r["inter_pct_testid__median"], r["inter_pct_named__median"]])
out.append(table(["类型", "技术", "n站", "整页 生成%", "库%", "原子%", "语义%", "骨架 生成%", "id 自动%", "交互 testid%", "交互 有名称%"], body))

H("T4 id 构成")
body = []
for gname, rs in GROUPS:
    body.append([gname, med(rs, "page_id_pct_el_with_id"), med(rs, "page_id_pct_auto"), med(rs, "page_id_pct_counter"), med(rs, "page_id_pct_semantic"), med(rs, "sk_id_pct_auto")])
out.append(table(["组", "元素带 id %", "id 中 自动生成%", "计数型%", "语义%", "骨架 id 自动%"], body))
idn = {"auto": 0, "counter": 0, "semantic": 0}
for r in ok:
    n = f(r.get("page_id_n_ids")) or 0
    for c in idn:
        idn[c] += n * (f(r.get(f"page_id_pct_{c}")) or 0) / 100
tot = sum(idn.values())
out.append("\n合并全部站点的 id：" + "，".join(f"{c} {round(100 * v / tot, 1)}%" for c, v in idn.items()) + f"（id 总数 {int(round(tot))}，n={len(ok)} 站）\n")
nums["id_pooled"] = {c: round(100 * v / tot, 1) for c, v in idn.items()}; nums["id_total"] = int(round(tot))
# top id rules overall
rc = Counter()
for r in ok:
    for part in (r.get("top_id_rules") or "").split(";"):
        if ":" in part:
            k, v = part.rsplit(":", 1)
            try:
                rc[k.strip()] += int(v)
            except ValueError:
                pass
out.append("\n各站 top_id_rules 合计（命中次数，只计每站前若干条）：" + "，".join(f"{k} {v}" for k, v in rc.most_common(14)) + "\n")

# ---------------------------------------------------------------- 4. refresh stability
H("T5 刷新（run1 vs run2，新 context 整页重载）：合并全部站点的变化率")
sbc = list(csv.DictReader(open(os.path.join(RES, "stability_by_category.csv"))))
for comp in ("r1r2", "r1r3"):
    body = [[r["region"], r["kind"], r["category"], r["n"], r["changed"], r["changed_pct"]] for r in sbc if r["comparison"] == comp]
    out.append(f"\n**{comp}**{'（只含 run3 判定为 SPA 的站）' if comp == 'r1r3' else ''}\n\n" + table(["区域", "种类", "类别", "n", "变化", "变化%"], body))
    nums[comp + "_pooled"] = {f"{r['region']}|{r['kind']}|{r['category']}": [int(r["n"]), int(r["changed"]), float(r["changed_pct"])] for r in sbc if r["comparison"] == comp}

H("T6 刷新：逐站看「至少有 1 处变化」的站数（分母 = 该站该信号 n>0）")
sigs = [("sk_id", "骨架 id"), ("sk_class", "骨架 class"), ("sk_aria", "骨架 aria-*"), ("sk_aria_idref", "骨架 aria idref"), ("sk_data_v", "骨架 data-v"),
        ("sk_testid", "骨架 testid"), ("sk_name", "骨架 可访问名称"), ("sk_tok_generated", "骨架 生成类 token"), ("sk_tok_library", "骨架 库前缀 token"),
        ("sk_tok_atomic", "骨架 原子 token"), ("sk_tok_semantic", "骨架 语义 token"), ("page_id", "整页 id"), ("page_class", "整页 class"),
        ("page_aria", "整页 aria"), ("page_name", "整页 名称")]
for comp in ("r1r2", "r1r3"):
    body = []
    for key, lab in sigs:
        den = chg = 0; worst = []
        for r in ok:
            if comp == "r1r3" and r.get("run3_spa") != "True":
                continue
            n = f(r.get(f"{comp}_{key}_n")); p = f(r.get(f"{comp}_{key}_chg_pct"))
            if not n:
                continue
            den += 1
            if p and p > 0:
                chg += 1; worst.append((p, r["slug"]))
        worst.sort(reverse=True)
        body.append([lab, den, chg, "; ".join(f"{s} {p:.0f}%" for p, s in worst[:4])])
        nums[f"{comp}_sites_changed_{key}"] = [chg, den]
    out.append(f"\n**{comp}**\n\n" + table(["信号", "有该信号的站", "有变化的站", "变化最多的站（变化%）"], body))

H("T7 ariaSnapshot 与 MCP ref 稳定性")
body = []
for gname, rs in GROUPS:
    body.append([gname, med(rs, "r1r2_aria_body_similarity"), med(rs, "r1r2_aria_sk_similarity"), med(rs, "r1r2_mcpref_same_pct"),
                 med(rs, "r1r3_aria_sk_similarity", True), med(rs, "r1r3_mcpref_same_pct", True)])
out.append(table(["组", "r1r2 body 相似度", "r1r2 骨架 相似度", "r1r2 MCP ref 相同%", "r1r3 骨架 相似度(SPA)", "r1r3 MCP ref 相同%(SPA)"], body))
ident = sum(1 for r in ok if f(r.get("r1r2_aria_sk_similarity")) == 1.0)
nsk = sum(1 for r in ok if f(r.get("r1r2_aria_sk_similarity")) is not None)
identb = sum(1 for r in ok if f(r.get("r1r2_aria_body_similarity")) == 1.0)
nb = sum(1 for r in ok if f(r.get("r1r2_aria_body_similarity")) is not None)
ref100 = sum(1 for r in ok if f(r.get("r1r2_mcpref_same_pct")) == 100.0)
nref = sum(1 for r in ok if f(r.get("r1r2_mcpref_same_pct")) is not None)
out.append(f"\nr1r2：骨架 ariaSnapshot 完全相同 {ident}/{nsk} 站；body ariaSnapshot 完全相同 {identb}/{nb} 站；MCP ref 全部相同 {ref100}/{nref} 站。\n")
nums.update(aria_sk_identical=[ident, nsk], aria_body_identical=[identb, nb], mcpref_all_same=[ref100, nref])
low = sorted(((f(r.get("r1r2_mcpref_same_pct")), r["slug"]) for r in ok if f(r.get("r1r2_mcpref_same_pct")) is not None))[:10]
out.append("MCP ref 相同% 最低的站（r1r2）：" + "；".join(f"{s} {p}" for p, s in low) + "\n")
spa = [r for r in ok if r.get("run3_spa") == "True"]
r3 = Counter((r.get("run3_spa") or "(no run3)") for r in ok)
out.append(f"\nrun3 状态：{dict(r3)}；SPA 站 n={len(spa)}\n")
nums["run3_spa_n"] = len(spa)
body = [[r["slug"], r["run3_link"][:30], r["run3_back"], r["run3_returned"], r.get("r1r3_sk_unmatched_pct"), r.get("r1r3_sk_id_chg_pct"), r.get("r1r3_sk_class_chg_pct"), r.get("r1r3_sk_aria_chg_pct"), r.get("r1r3_mcpref_same_pct")] for r in spa]
out.append(table(["SPA 站", "点击的链接", "返回方式", "回到原 URL", "骨架未对齐%", "骨架 id 变%", "骨架 class 变%", "骨架 aria 变%", "MCP ref 同%"], body))

# ---------------------------------------------------------------- 6. interactive locatability
H("T8 交互元素可定位性（可见交互元素；中位数（范围，n=站数））")
im = [("inter_n", "交互元素数"), ("inter_pct_testid", "有 data-testid 类属性%"), ("inter_pct_testid_broad", "有任意 test 属性%"), ("inter_pct_named", "有可访问名称%"),
      ("inter_src_text", "名称来自文本%"), ("inter_src_aria-label", "名称来自 aria-label%"), ("inter_src_aria-labelledby", "来自 labelledby%"), ("inter_src_title", "来自 title%"),
      ("inter_pct_button_link_unnamed", "按钮/链接无名称%"), ("inter_pct_pseudo_cursor", "伪按钮(仅 cursor:pointer)%"), ("inter_pct_role_generic", "role 为 generic/无%"),
      ("inter_pct_has_id", "有 id%"), ("inter_pct_semantic_id", "有非自动 id%"), ("inter_pct_nonhash_class", "至少 1 个非哈希 class%"), ("inter_pct_link_href", "链接有 href%")]
body = []
for key, lab in im:
    body.append([lab] + [med(rs, key) for _, rs in GROUPS[1:]])
out.append(table(["指标", "官网/文档", "生产站", "后台模板", "非后台"], body))
for key, lab in im:
    nums[f"med_{key}"] = {g: (round(statistics.median(vals(rs, key)), 1) if vals(rs, key) else None) for g, rs in GROUPS}
out.append("\n骨架区内：\n")
body = []
for key, lab in im:
    k2 = "sk_" + key
    if k2 in ok[0]:
        body.append([lab] + [med(rs, k2) for _, rs in GROUPS[1:]])
out.append(table(["指标(骨架)", "官网/文档", "生产站", "后台模板", "非后台"], body))
out.append("\n后台模板逐站：\n")
adm = [r for r in ok if r["group"] == "admin"]
body = [[r["slug"].replace("admin-", ""), r["det_framework"], r["det_ui"], r["inter_n"], r["inter_pct_testid"], r["inter_pct_named"], r["inter_pct_button_link_unnamed"],
         r["inter_pct_pseudo_cursor"], r["inter_pct_role_generic"], r["inter_pct_semantic_id"], r["inter_pct_nonhash_class"], r["inter_pct_link_href"],
         r["r1r2_sk_id_chg_pct"], r["r1r2_mcpref_same_pct"]] for r in adm]
out.append(table(["模板", "框架", "UI 库", "交互n", "testid%", "有名称%", "按钮/链接无名称%", "伪按钮%", "generic%", "非自动id%", "非哈希class%", "链接href%", "r1r2 骨架id变%", "r1r2 ref同%"], body))
# sites with zero testid
z = sum(1 for r in ok if f(r.get("inter_pct_testid")) == 0)
nums["sites_testid_zero"] = [z, len(ok)]
nt = sum(1 for r in ok if (f(r.get("inter_pct_testid")) or 0) >= 50)
nums["sites_testid_ge50"] = [nt, len(ok)]
out.append(f"\n交互元素 testid 覆盖为 0 的站：{z}/{len(ok)}；≥50% 的站：{nt}/{len(ok)}\n")

# ---------------------------------------------------------------- ranking
H("T9 排名（data/rankings.csv）")
rk = list(csv.DictReader(open(os.path.join(DATA, "rankings.csv"))))
for cat, lab in (("A", "A 框架/元框架"), ("B", "B CSS 方案"), ("C", "C UI 组件库")):
    body = []
    for r in rk:
        if r["category"] == cat and r["eligible"] in ("True", "true", "1", "yes") and int(r["rank_in_category"] or 99) <= 12:
            body.append([r["rank_in_category"], r["package"], f"{int(r['last_month_downloads']) / 1e6:.1f}M", r["github_repo"], r["github_stars"],
                         r["latest_version"], "用户列表" if r["candidate_source"] == "user" else "补充", "前10" if r["in_top10"] in ("True", "true", "1", "yes") else "—"])
    out.append(f"\n**{lab}**（下载窗口 {rk[0]['period_start']}..{rk[0]['period_end']}）\n\n" + table(["#", "包", "月下载", "仓库", "star", "最新版", "来源", "入选"], body))
excl = [[r["category"], r["package"], f"{int(r['last_month_downloads'] or 0) / 1e6:.1f}M", (r["note"] or "")[:90]] for r in rk if r["eligible"] not in ("True", "true", "1", "yes")]
out.append("\n未参与排名的候选（理由见 note）：\n\n" + table(["cat", "包", "月下载", "理由"], excl))

open(os.path.join(RES, "report_tables.md"), "w").write("# 报告用数字表（由 scripts/report_tables.py 从 results/*.csv 自动生成，勿手改）\n" + "".join(out))
json.dump(nums, open(os.path.join(RES, "report_numbers.json"), "w"), ensure_ascii=False, indent=1)
print("wrote results/report_tables.md, results/report_numbers.json")
