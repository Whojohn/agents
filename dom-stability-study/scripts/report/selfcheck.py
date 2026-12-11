#!/usr/bin/env python3
"""Self-check: re-derive randomly chosen report numbers from the raw inputs, without tables.py.

Two rounds, each drawn once and then kept fixed below (so that later template edits do not change them):
  round 1 (report finalised, 2026-12-11): random.Random('20261211|selfcheck').sample(<numeric {{key}} references in
          report_template.md.in, sorted>, 10) -- 347 numeric references at that time;
  round 2 (after the independent review, 2026-12-11): random.Random('20261211|selfcheck-r2').sample(<same rule>, 10)
          -- 523 numeric references in the revised template.
"Numeric reference" = a distinct {{key}} (not {{table:...}}) whose value in numbers.json contains a digit.
Each verifier below recomputes its number with its own code from results/site_metrics.csv, raw/<site>/analysis.json,
raw/<site>/status.json, raw/<site>/run*/dom.json.gz + ax.json.gz, data/candidates/*.order.csv or
results/report_tables/_extract/*.csv, and compares the result with results/report_tables/numbers.json (what the report
prints). The round-2 verifiers re-implement the element alignment, structural paths and locator uniqueness in Python
from the raw DOM records instead of reading extract.mjs output.

Output: results/report_tables/t9_selfcheck.{md,csv}; exit code 1 if any number does not match.
"""
import csv
import glob
import json
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'results', 'report_tables')

ROUNDS = [
    ('第 1 轮', '20261211|selfcheck', 347,
     ['snap_r1_r2_ref_same_inter_ALL_frac', 'snap_r1_r2_aria_diff_ADMIN_pos', 'clst_bootstrap_n', 'st12_pgi_aria_elem_pos',
      'cls_pg_inst_semantic_pool_noprism', 'loc_pg_only_class_or_path_ALL_frac', 'capture_first', 'idrule_random_family_n',
      'n_rejected_total', 'cls_pg_inst_semantic_pool_ADMIN']),
    ('第 2 轮', '20261211|selfcheck-r2', 523,
     ['loc_pg_named_pua_ADMIN_pool', 'sv_st12_pgi_path_ALL_frac', 'n_run3_ok_C', 'st12_pgi_class_semantic_token_frac',
      'align12_pgi_ADM-ant-design-pro', 'id_auto_medpool_A', 'fam_st12_pgi_aria_idref_sites', 'sv_st12_pgi_text_ALL_lbfrac',
      'loc_pg_only_class_or_path_ADMIN_frac', 'pool_min']),
]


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



# ---------------------------------------------------------------------------
# round 2: element-level helpers re-implemented from the raw DOM records (not extract.mjs)
# ---------------------------------------------------------------------------
import gzip
import statistics

_RUN = {}
NON_ROLES = {'', 'generic', 'none', 'presentation', 'StaticText', 'InlineTextBox'}
TESTID = ['data-testid', 'data-test', 'data-cy', 'data-qa']
IDREF = {'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-details',
         'aria-errormessage', 'aria-flowto'}


def run(sid, rn):
    """(recs, ax_by_index) of raw/<sid>/<rn>; None if the run is missing or not ok."""
    key = (sid, rn)
    if key not in _RUN:
        d = P('raw', sid, rn)
        try:
            with open(os.path.join(d, 'meta.json'), encoding='utf-8') as f:
                ok = json.load(f).get('ok') is True
        except OSError:
            ok = False
        if not ok or not os.path.exists(os.path.join(d, 'dom.json.gz')):
            _RUN[key] = None
        else:
            with gzip.open(os.path.join(d, 'dom.json.gz'), 'rt', encoding='utf-8') as f:
                recs = json.load(f)['recs']
            ax = {}
            if os.path.exists(os.path.join(d, 'ax.json.gz')):
                with gzip.open(os.path.join(d, 'ax.json.gz'), 'rt', encoding='utf-8') as f:
                    a = json.load(f)
                for k, idx in enumerate(a.get('inter') or []):
                    if k < len(a.get('nodes') or []) and a['nodes'][k]:
                        ax[idx] = a['nodes'][k]
            _RUN[key] = (recs, ax)
    return _RUN[key]


def vis_inter(recs):
    return [i for i, r in enumerate(recs) if r.get('it') and r.get('v')]


def align_pairs(ra, ia, rb, ib):
    """run-A index -> run-B index; key = tag | first 60 chars of text | resolved href, duplicates numbered in document order."""
    def keyed(recs, idxs):
        seen, out = {}, {}
        for i in idxs:
            r = recs[i]
            k = f"{r.get('t')}|{(r.get('x') or '')[:60]}|{r.get('h') or ''}"
            n = seen.get(k, 0)
            seen[k] = n + 1
            out[(k, n)] = i
        return out
    ka, kb = keyed(ra, ia), keyed(rb, ib)
    return {i: kb[k] for k, i in ka.items() if k in kb}


def struct_paths(recs):
    kids = {}
    for i, r in enumerate(recs):
        if r.get('p', -1) >= 0:
            kids.setdefault(r['p'], []).append(i)
    pos = {c: n + 1 for lst in kids.values() for n, c in enumerate(lst)}
    out = [None] * len(recs)
    for i, r in enumerate(recs):  # parents precede children in document order
        if r.get('p', -1) < 0:
            out[i] = r.get('t')
        else:
            out[i] = f"{out[r['p']]}>{r.get('t')}:{pos[i]}{'@s' if (r.get('sd') or 0) > 0 else ''}"
    return out


def index_of(keys):
    ix = {}
    for i, k in keys:
        if k is not None and k != '':
            ix.setdefault(k, []).append(i)
    return ix


def v_named_pua_admin():
    pua = named = 0
    for s in SITES:
        if GROUP[s] != 'ADMIN':
            continue
        recs, ax = run(s, 'run1')
        for i in vis_inter(recs):
            nm = (ax.get(i) or {}).get('name') or ''
            if nm.strip():
                named += 1
                pua += 1 if any(0xE000 <= ord(ch) <= 0xF8FF for ch in nm) else 0
    return pct1(pua / named), f'raw/<ADMIN 站>/run1 dom.json.gz（it 且 v 的元素）+ ax.json.gz（inter→nodes 对应）：名称含 U+E000–U+F8FF 的 {pua} / 有非空名称的 {named}'


def _survival(strategy, rn='run2'):
    """Σ same, Σ valid, Σ run1-unique over all sites for 'path' or 'text' (pgi scope), Python re-implementation."""
    same = valid = uniq = 0
    for s in SITES:
        A, B = run(s, 'run1'), run(s, rn)
        if not A or not B:
            continue
        ra, rb = A[0], B[0]
        ia, ib = vis_inter(ra), vis_inter(rb)
        pairs = align_pairs(ra, ia, rb, ib)
        if strategy == 'path':
            pa, pb = struct_paths(ra), struct_paths(rb)
            ixa, ixb = index_of(enumerate(pa)), index_of(enumerate(pb))
            key = lambda i: pa[i]
        else:  # exact text among visible interactive elements
            ixa = index_of((i, ra[i].get('x')) for i in ia)
            ixb = index_of((i, rb[i].get('x')) for i in ib)
            key = lambda i: ra[i].get('x') or None
        for i in ia:
            k = key(i)
            if k is None or ixa.get(k) != [i]:
                continue
            uniq += 1
            if i not in pairs:
                continue
            valid += 1
            same += 1 if ixb.get(k) == [pairs[i]] else 0
    return same, valid, uniq


def v_path_survival():
    same, valid, uniq = _survival('path')
    return f'{thousands(same)}/{thousands(valid)}', f'Python 重写：run1↔run2 可见交互元素按 tag|文字前 60|href 对齐，结构路径 = 每级「标签:在父元素子元素中的序号」；run2 中该路径唯一且就是对齐元素的 / 对齐上的（run1 唯一 {thousands(uniq)}）'


def v_text_lb():
    same, valid, uniq = _survival('text')
    return f'{thousands(same)}/{thousands(uniq)}', f'Python 重写：可见交互元素中文字唯一的定位器，run2 中仍唯一且就是对齐元素的 / run1 唯一的（可比较 {thousands(valid)}）'


def v_run3_ok_c():
    n = 0
    for s in SITES:
        with open(P('raw', s, 'status.json'), encoding='utf-8') as f:
            st = json.load(f)
        if GROUP[s] == 'C' and st.get('run3_status') == 'ok':
            n += 1
    return str(n), 'raw/<C 组站>/status.json 的 run3_status == ok 计数'


def v_class_semantic_token():
    chg = tot = 0
    for s in SITES:
        pi = an(s)['stability']['r1_r2']['page_inter']
        n = pi.get('class_semantic_token_pairs') or 0
        r = pi.get('class_semantic_token_change_rate')
        if not n or r is None:
            continue
        tot += n
        chg += round(r * n)
    return f'{thousands(chg)}/{thousands(tot)}', 'analysis.json stability.r1_r2.page_inter：Σ round(class_semantic_token_change_rate × class_semantic_token_pairs) / Σ class_semantic_token_pairs（不经 site_metrics.csv）'


def v_align_antpro():
    ra, rb = run('ADM-ant-design-pro', 'run1')[0], run('ADM-ant-design-pro', 'run2')[0]
    ia, ib = vis_inter(ra), vis_inter(rb)
    return f'{len(align_pairs(ra, ia, rb, ib))}/{len(ia)}', 'Python 重写对齐：raw/ADM-ant-design-pro/run{1,2} 可见交互元素按 tag|文字前 60|href（重复的按文档顺序编号）对齐上的 / run1 可见交互元素'


def v_id_auto_medpool_a():
    ratios, auto, wid = [], 0, 0
    for s in SITES:
        if GROUP[s] != 'A':
            continue
        d = an(s)['runs']['run1']['page']['id']
        if d['elements_with_id']:
            ratios.append(d['auto'] / d['elements_with_id'])
        auto += d['auto']
        wid += d['elements_with_id']
    return f'{pct1(statistics.median(ratios))}（{pct1(auto / wid)}）', f'analysis.json runs.run1.page.id（A 组）：auto / elements_with_id 在有 id 的 {len(ratios)} 站上取中位数（Σ auto {auto} / Σ elements_with_id {wid}）'


def v_idref_sites():
    pos = n = 0
    for s in SITES:
        A, B = run(s, 'run1'), run(s, 'run2')
        if not A or not B:
            continue
        ra, rb = A[0], B[0]
        pairs = align_pairs(ra, vis_inter(ra), rb, vis_inter(rb))
        has = chg = False
        for i, j in pairs.items():
            aa = {k: v for k, v in (ra[i].get('a') or {}).items() if k in IDREF}
            ab = {k: v for k, v in (rb[j].get('a') or {}).items() if k in IDREF}
            if aa or ab:
                has = True
                chg = chg or aa != ab
        n += has
        pos += chg
    return f'{pos}/{n}', 'Python 重写：对齐上的可见交互元素对中，任一边带 aria-labelledby/describedby/controls/owns/activedescendant/details/errormessage/flowto 的站为分母，其中有值不同或只在一边出现的站为分子'


# R5 id rules, rewritten in Python from scripts/measure/README.md §6 R5 (the table plus random-segment; the site-level
# random-family rule is left out — it only ever matches ids that contain both letters and digits)
ID_AUTO_RULES = [re.compile(x) for x in [
    r'^radix-', r'^headlessui-', r'^react-aria\d*-', r'^base-ui-', r'^(reka|radix-vue)-',
    r'(^|[^\w:]|\b):(r[0-9a-v]+|R[0-9a-v]*(H[0-9a-v]+)?):(?![A-Za-z0-9:])',
    r'«(r[0-9a-v]+|R[0-9a-v]*(H[0-9a-v]+)?)»',
    r'(^|[-:«])_(r_[0-9a-v]+|R_[0-9a-v]*(H[0-9a-v]+)?)_($|[-:»_])',
    r'^mui-.*\d', r'^mantine-([rR][0-9a-v]+|[a-z0-9]{6,})($|-)', r'^rc[_-].*\d', r'^el-id-\d+-\d+',
    r'(^|[-_])v-\d+(-\d+)*($|[-_])', r'^p[rv]_id_\d+', r'^__BVID__\d+', r'^(mat|cdk|mat-mdc)-[\w-]*\d+$',
    r'^ember\d+$', r'(^|[-_])cl-\d+($|[-_])',
    r'(?i)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', r'(?i)(^|[^0-9a-f])[0-9a-f]{12,}($|[^0-9a-f])',
    r'\d{4,}']]


def _looks_random(seg):
    letters = [c for c in seg if c.isalpha()]
    if re.search(r'[A-Za-z]\d+[A-Za-z]', seg) and sum(c.isdigit() for c in seg) >= 2:
        return True
    flips = sum(1 for a, b in zip(letters, letters[1:]) if a.isupper() != b.isupper())
    return len(letters) > 1 and flips / (len(letters) - 1) >= 0.4


def id_is_auto(v):
    if any(rx.search(v) for rx in ID_AUTO_RULES):
        return True
    return any(len(sg) >= 8 and sg.isalnum() and re.search(r'[A-Za-z]', sg) and re.search(r'\d', sg) and _looks_random(sg)
               for sg in re.split(r'[-_.:]', v))


def v_only_class_or_path_admin():
    """elements whose only unique locator is a class combination or the structural path = visible interactive elements
    with none of role+name / testid / non-auto id / text / href unique (the path is always unique). Ids are classified
    with id_is_auto (R5 rewritten in Python); the count is also taken with every id non-auto and with none, to show how
    much the classification matters."""
    res = []
    for mode in ('rules', 'all', 'none'):
        num = den = 0
        for s in SITES:
            if GROUP[s] != 'ADMIN':
                continue
            recs, ax = run(s, 'run1')
            pgi = vis_inter(recs)
            den += len(pgi)
            def rn(i):
                a = ax.get(i)
                return a['role'] + '\0' + a['name'] if a and not a.get('ign') and a.get('role') not in NON_ROLES and (a.get('name') or '').strip() else None
            def tid(r):
                a = r.get('a') or {}
                return next((k + '=' + str(a[k]) for k in TESTID if k in a), None)
            def id_ok(v):
                return bool(v) and (mode == 'all' or (mode == 'rules' and not id_is_auto(v)))
            ix_rn = index_of((i, rn(i)) for i in pgi)
            ix_tx = index_of((i, recs[i].get('x')) for i in pgi)
            ix_id = index_of((i, r.get('id')) for i, r in enumerate(recs))
            ix_ti = index_of((i, tid(r)) for i, r in enumerate(recs))
            ix_hr = index_of((i, (r.get('a') or {}).get('href') if isinstance((r.get('a') or {}).get('href'), str) else None) for i, r in enumerate(recs))
            for i in pgi:
                r = recs[i]
                u = (ix_rn.get(rn(i)) == [i] if rn(i) else False) or (ix_ti.get(tid(r)) == [i] if tid(r) else False) \
                    or (id_ok(r.get('id')) and ix_id.get(r['id']) == [i]) \
                    or (ix_tx.get(r.get('x')) == [i] if r.get('x') else False) \
                    or (ix_hr.get((r.get('a') or {}).get('href')) == [i] if (r.get('a') or {}).get('href') else False)
                num += 0 if u else 1
        res.append((num, den))
    (n, den), (lo, _), (hi, _) = res
    return f'{thousands(n)}/{thousands(den)}', (f'Python 重写（ADMIN 10 站 run1）：可见交互元素中 role+name / testid / 非自动 id / 文字 / href '
        f'都不唯一的个数；id 按 README R5 规则的 Python 重写判自动（不含站点级 random-family）。对照：id 全算非自动 {lo}，全算自动 {hi}')


def v_pool_min():
    sizes = {}
    for f in glob.glob(P('data', 'candidates', '*.order.csv')):
        sizes[os.path.basename(f)] = len(rows(f))
    k = min(sizes, key=sizes.get)
    return str(sizes[k]), f'data/candidates/*.order.csv 每个文件的行数取最小（{k}，共 {len(sizes)} 个技术）'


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
    'loc_pg_named_pua_ADMIN_pool': ('6.2', v_named_pua_admin),
    'sv_st12_pgi_path_ALL_frac': ('7（表、第 5 项）', v_path_survival),
    'n_run3_ok_C': ('1.3', v_run3_ok_c),
    'st12_pgi_class_semantic_token_frac': ('4.1', v_class_semantic_token),
    'align12_pgi_ADM-ant-design-pro': ('1.5', v_align_antpro),
    'id_auto_medpool_A': ('3.2', v_id_auto_medpool_a),
    'fam_st12_pgi_aria_idref_sites': ('速览 5', v_idref_sites),
    'sv_st12_pgi_text_ALL_lbfrac': ('7 第 3 项', v_text_lb),
    'loc_pg_only_class_or_path_ADMIN_frac': ('6.2', v_only_class_or_path_admin),
    'pool_min': ('1.2', v_pool_min),
}


def main():
    with open(os.path.join(OUT, 'numbers.json'), encoding='utf-8') as f:
        N = json.load(f)
    out, bad, notes = [], 0, []
    for rname, seed, nref, drawn in ROUNDS:
        rbad = 0
        for k in drawn:
            where, fn = VERIFY[k]
            got, how = fn()
            shown = str(N.get(k, '〔缺〕'))
            ok = got == shown
            rbad += 0 if ok else 1
            out.append([rname, k, where, shown, got, '一致' if ok else '**不一致**', how])
        bad += rbad
        notes.append(f'{rname}：`random.Random("{seed}").sample(...)`，从模板当时的 {nref} 个数字型引用里抽 10 个，{len(drawn) - rbad}/{len(drawn)} 一致')
    hdr = ['轮次', '数字（numbers.json 键）', '报告位置', '报告中的值', '复算值', '结果', '复算方法（独立代码，不调用 tables.py）']
    with open(os.path.join(OUT, 't9_selfcheck.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(hdr)
        w.writerows(out)
    md = ['| ' + ' | '.join(hdr) + ' |', '|' + '---|' * len(hdr)]
    for r in out:
        md.append('| ' + ' | '.join(str(c).replace('|', '\\|') for c in r) + ' |')
    md.append('')
    md.append('抽样（键固定写在 scripts/report/selfcheck.py）：' + '；'.join(notes) + f'。合计 {len(out) - bad}/{len(out)} 一致。')
    with open(os.path.join(OUT, 't9_selfcheck.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(md) + '\n')
    print(f'selfcheck: {len(out) - bad}/{len(out)} match')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
