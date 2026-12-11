#!/usr/bin/env python3
"""Self-check: re-derive 10 randomly chosen report numbers from the raw inputs, without tables.py.

The 10 keys were drawn once, when the report template was final (2026-12-11), with
    random.Random('20261211|selfcheck').sample(<numeric {{key}} references in report_template.md.in, sorted>, 10)
(347 numeric references at that time; the draw is kept fixed below so that later template edits do not change it).
Each verifier below recomputes its number with its own code from results/site_metrics.csv, raw/<site>/analysis.json,
raw/<site>/status.json, data/candidates/*.order.csv or results/report_tables/_extract/*.csv, and compares the result
with results/report_tables/numbers.json (what the report prints).

Output: results/report_tables/t9_selfcheck.{md,csv}; exit code 1 if any number does not match.
"""
import csv
import glob
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'results', 'report_tables')

SEED = '20261211|selfcheck'
DRAWN = ['snap_r1_r2_ref_same_inter_ALL_frac', 'snap_r1_r2_aria_diff_ADMIN_pos', 'clst_bootstrap_n', 'st12_pgi_aria_elem_pos',
         'cls_pg_inst_semantic_pool_noprism', 'loc_pg_only_class_or_path_ALL_frac', 'capture_first', 'idrule_random_family_n',
         'n_rejected_total', 'cls_pg_inst_semantic_pool_ADMIN']


def P(*a):
    return os.path.join(ROOT, *a)


def rows(path):
    with open(path, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


SM = rows(P('results', 'site_metrics.csv'))
SITES = [r['site_id'] for r in SM]
GROUP = {r['site_id']: r['group'] for r in SM}


def an(sid):
    with open(P('raw', sid, 'analysis.json'), encoding='utf-8') as f:
        return json.load(f)


def thousands(n):
    return f'{n:,}'


def pct1(x):
    s = f'{100 * x:.1f}'.rstrip('0').rstrip('.')
    return s + '%'


# each verifier returns (recomputed value as printed, how it was recomputed)
def v_snap_ref_same_inter():
    num = den = 0
    for s in SITES:
        r = an(s)['stability']['r1_r2']['ai_refs']
        m = r.get('interactive_matched') or 0
        num += round((r.get('interactive_same_ref_ratio') or 0) * m)
        den += m
    return f'{thousands(num)}/{thousands(den)}', 'analysis.json stability.r1_r2.ai_refs：Σ round(interactive_same_ref_ratio × interactive_matched) / Σ interactive_matched，108 站'


def v_aria_diff_admin_pos():
    pos = n = 0
    for s in SITES:
        if GROUP[s] != 'ADMIN':
            continue
        d = an(s)['stability']['r1_r2'].get('aria_diff') or {}
        if (d.get('lines_a') or 0) + (d.get('lines_b') or 0) == 0:
            continue
        n += 1
        pos += 1 if (d.get('edits') or 0) > 0 else 0
    return f'{pos}/{n}', 'analysis.json stability.r1_r2.aria_diff.edits > 0 的 ADMIN 站 / 有 aria 快照的 ADMIN 站'


def v_bootstrap_n():
    n = 0
    for r in SM:
        techs = set()
        for col in ('tech_framework', 'tech_meta_framework', 'tech_styling', 'tech_ui'):
            techs.update(t.strip() for t in (r.get(col) or '').split(';') if t.strip())
        if 'bootstrap' in techs and float(r.get('pg_cls_tokens_inst') or 0) > 0:
            n += 1
    return str(n), 'site_metrics.csv：tech_framework/meta_framework/styling/ui 含 bootstrap 且 pg_cls_tokens_inst > 0 的站数'


def v_aria_elem_pos():
    pos = n = 0
    for r in SM:
        v = r.get('st12_pgi_aria_elem_change_rate')
        if v in (None, '', 'NA'):
            continue
        n += 1
        pos += 1 if float(v) > 0 else 0
    return f'{pos}/{n}', 'site_metrics.csv 列 st12_pgi_aria_elem_change_rate：>0 的站 / 非空的站（不经 analysis.json）'


def v_semantic_noprism():
    sem = prism = tot = 0
    for s in SITES:
        c = an(s)['runs']['run1']['page']['cls']
        sem += c['semantic_inst']
        prism += (c.get('subrules') or {}).get('library:prism', 0)
        tot += c['tokens_inst']
    return pct1((sem + prism) / tot), f'analysis.json runs.run1.page.cls：(Σ semantic_inst {thousands(sem)} + Σ subrules["library:prism"] {thousands(prism)}) / Σ tokens_inst {thousands(tot)}'


def v_only_class_or_path():
    num = den = 0
    for r in rows(P('results', 'report_tables', '_extract', 'locators_run1.csv')):
        if r['scope'] != 'pg':
            continue
        num += int(r['only_class_or_path'])
        den += int(r['visible'])
    return f'{thousands(num)}/{thousands(den)}', '_extract/locators_run1.csv（extract.mjs 输出）scope=pg：Σ only_class_or_path / Σ visible'


def v_capture_first():
    ts = []
    for s in SITES:
        with open(P('raw', s, 'status.json'), encoding='utf-8') as f:
            ts.append(json.load(f)['started_at'])
    return min(ts), 'raw/<站>/status.json 的 started_at 最小值（108 站）'


def v_random_family_n():
    n = 0
    for r in SM:
        for part in (r.get('pg_id_auto_rules') or '').split(';'):
            if part.strip().startswith('random-family='):
                n += int(part.split('=')[1])
    return str(n), 'site_metrics.csv 列 pg_id_auto_rules 中 random-family=<n> 求和'


def v_rejected_total():
    n = 0
    for f in sorted(glob.glob(P('data', 'candidates', '*.order.csv'))):
        n += sum(1 for r in rows(f) if (r.get('eligible') or '').strip() == 'no')
    return str(n), 'data/candidates/*.order.csv 中 eligible=no 的行数（全部 order 文件）'


def v_semantic_admin():
    sem = tot = 0
    for s in SITES:
        if GROUP[s] != 'ADMIN':
            continue
        c = an(s)['runs']['run1']['page']['cls']
        sem += c['semantic_inst']
        tot += c['tokens_inst']
    return pct1(sem / tot), f'analysis.json runs.run1.page.cls（ADMIN 10 站）：Σ semantic_inst {thousands(sem)} / Σ tokens_inst {thousands(tot)}'


VERIFY = {
    'snap_r1_r2_ref_same_inter_ALL_frac': ('4.5', v_snap_ref_same_inter),
    'snap_r1_r2_aria_diff_ADMIN_pos': ('4.5', v_aria_diff_admin_pos),
    'clst_bootstrap_n': ('3.1', v_bootstrap_n),
    'st12_pgi_aria_elem_pos': ('4.1', v_aria_elem_pos),
    'cls_pg_inst_semantic_pool_noprism': ('3.1、8.14', v_semantic_noprism),
    'loc_pg_only_class_or_path_ALL_frac': ('速览 9、6.1', v_only_class_or_path),
    'capture_first': ('1.1', v_capture_first),
    'idrule_random_family_n': ('3.2', v_random_family_n),
    'n_rejected_total': ('1.2', v_rejected_total),
    'cls_pg_inst_semantic_pool_ADMIN': ('1.7', v_semantic_admin),
}


def main():
    with open(os.path.join(OUT, 'numbers.json'), encoding='utf-8') as f:
        N = json.load(f)
    out, bad = [], 0
    for k in DRAWN:
        where, fn = VERIFY[k]
        got, how = fn()
        shown = str(N.get(k, '〔缺〕'))
        ok = got == shown
        bad += 0 if ok else 1
        out.append([k, where, shown, got, '一致' if ok else '**不一致**', how])
    hdr = ['数字（numbers.json 键）', '报告位置', '报告中的值', '复算值', '结果', '复算方法（独立代码，不调用 tables.py）']
    with open(os.path.join(OUT, 't9_selfcheck.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(hdr)
        w.writerows(out)
    md = ['| ' + ' | '.join(hdr) + ' |', '|' + '---|' * len(hdr)]
    for r in out:
        md.append('| ' + ' | '.join(str(c).replace('|', '\\|') for c in r) + ' |')
    md.append('')
    md.append(f'抽样：`random.Random("{SEED}").sample(...)`，从模板中 347 个数字型引用里抽 10 个（2026-12-11 抽定，固定在 scripts/report/selfcheck.py）。结果：{len(out) - bad}/{len(out)} 一致。')
    with open(os.path.join(OUT, 't9_selfcheck.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(md) + '\n')
    print(f'selfcheck: {len(out) - bad}/{len(out)} match')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
