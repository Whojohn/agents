#!/usr/bin/env python3
"""Build every table / number used in report.md.

usage: python3 -I scripts/report/tables.py [project_root]
inputs : data/rankings.csv, data/rankings_all.csv, scripts/rankings/candidates.py (user candidate list, parsed with ast),
         data/sites.csv, data/sites_dedup_map.csv, data/candidates/*.order.csv,
         results/site_metrics.csv, raw/<site>/{analysis.json,status.json},
         results/report_tables/_extract/*.csv (from scripts/report/extract.mjs),
         results/classifier_audit*.csv (optional, human/agent labels), scripts/measure/qa.py (MAP, parsed with ast)
outputs: results/report_tables/<name>.csv and <name>.md (one markdown table per name), numbers.json (scalar numbers
         referenced as {{key}} by scripts/report/report_template.md).

Conventions
- median: per-site value, sites where the denominator is 0 are left out (n = sites with a value).
- pooled ("样本内合计"): sum of numerators over sites / sum of denominators over sites (large pages weigh more).
- sites>0 ("至少有一个的站点数"): sites whose numerator >= 1, out of sites whose denominator > 0.
"""
import ast
import csv
import datetime
import glob
import json
import os
import re
import statistics
import sys
from collections import Counter, defaultdict

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'results', 'report_tables')
EXT = os.path.join(OUT, '_extract')
os.makedirs(OUT, exist_ok=True)
csv.field_size_limit(10 ** 8)
class _Numbers(dict):
    """numbers.json: refuses to silently overwrite a key with a different value (guards against key collisions)."""
    def __setitem__(self, k, v):
        if k in self and self[k] != v:
            raise KeyError(f'numbers.json key collision: {k!r}: {self[k]!r} -> {v!r}')
        super().__setitem__(k, v)


N = _Numbers()  # scalar numbers for the template
TABLES = {}     # name -> markdown


def P(*a):
    return os.path.join(ROOT, *a)


def rcsv(path):
    with open(path, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def rjson(path, d=None):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return d


def fnum(v):
    if v is None or v == '':
        return None
    try:
        return float(v)
    except ValueError:
        return None


def pct(x, d=1):
    if x is None:
        return '–'
    s = f'{100 * x:.{d}f}'
    if '.' in s:
        s = s.rstrip('0').rstrip('.')
    return s + '%'


def med(xs):
    xs = [x for x in xs if x is not None]
    return statistics.median(xs) if xs else None


def write_table(name, header, rows, note=None):
    """rows: list of lists (already formatted strings). Writes <name>.csv and <name>.md."""
    with open(os.path.join(OUT, name + '.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    md = ['| ' + ' | '.join(header) + ' |', '|' + '---|' * len(header)]
    for r in rows:
        md.append('| ' + ' | '.join(str(c).replace('|', '\\|').replace('\n', ' ') for c in r) + ' |')
    if note:
        md.append('')
        md.append(note)
    TABLES[name] = '\n'.join(md)
    with open(os.path.join(OUT, name + '.md'), 'w', encoding='utf-8') as f:
        f.write(TABLES[name] + '\n')


def fmt_int(n):
    return f'{int(n):,}'


# ---------------------------------------------------------------------------
# load
# ---------------------------------------------------------------------------
SM = rcsv(P('results', 'site_metrics.csv'))
SMD = {r['site_id']: r for r in SM}
SITES = rcsv(P('data', 'sites.csv'))
DEDUP = rcsv(P('data', 'sites_dedup_map.csv'))
AN = {sid: rjson(P('raw', sid, 'analysis.json'), {}) for sid in SMD}
STATUS = {sid: rjson(P('raw', sid, 'status.json'), {}) for sid in SMD}
GROUPS = ['A', 'B', 'C', 'ADMIN']


def group_sets():
    g = {'ALL': list(SMD)}
    for k in GROUPS:
        g[k] = [s for s in SMD if SMD[s]['group'] == k]
    g['A+B+C'] = [s for s in SMD if SMD[s]['group'] != 'ADMIN']
    return g


GS = group_sets()
GROUP_LABEL = {'ALL': '全部', 'A': 'A 框架', 'B': 'B CSS 方案', 'C': 'C 组件库', 'ADMIN': 'ADMIN 后台', 'A+B+C': 'A+B+C（非后台）'}


def techs_of(sid, cols=('tech_framework', 'tech_meta_framework', 'tech_styling', 'tech_ui')):
    out = []
    for c in cols:
        out += [t for t in SMD[sid].get(c, '').split(';') if t]
    return out


def tech_sets():
    """runtime-detected tech -> sites (same membership as results/by_tech.csv: tech_detected, non-minor)."""
    cat = {}
    by = defaultdict(list)
    for sid, r in SMD.items():
        for c, label in (('tech_framework', '框架'), ('tech_meta_framework', '元框架'), ('tech_styling', '样式'), ('tech_ui', 'UI 库')):
            for t in [t for t in r.get(c, '').split(';') if t]:
                by[t].append(sid)
                cat[t] = label
        if not r.get('tech_framework') and not r.get('tech_meta_framework'):
            by['no-framework-detected'].append(sid)
            cat['no-framework-detected'] = '框架'
    return by, cat


TS, TCAT = tech_sets()

# ---------------------------------------------------------------------------
# 0. meta numbers
# ---------------------------------------------------------------------------
N['n_pages'] = len(SM)
N['n_input_rows'] = len(DEDUP)
for k in GROUPS:
    N[f'n_{k}'] = len(GS[k])
    N[f'n_input_{k}'] = sum(1 for d in DEDUP if d['group'] == k)
roles = Counter(r['role'] for r in SM)
N['n_official'] = roles.get('official', 0)
N['n_production'] = roles.get('production', 0)
N['n_admin_role'] = roles.get('admin', 0)
st = Counter(r['status'] for r in SM)
N['n_status_ok'] = st.get('ok', 0)
N['status_dist'] = ', '.join(f'{k}={v}' for k, v in sorted(st.items()))
r3 = Counter(r['run3_status'] for r in SM)
N['n_run3_ok'] = r3.get('ok', 0)
N['run3_dist'] = '、'.join(f'{k} {v}' for k, v in sorted(r3.items(), key=lambda kv: -kv[1]))
for k in GROUPS:
    N[f'n_run3_ok_{k}'] = sum(1 for s in GS[k] if SMD[s]['run3_status'] == 'ok')
starts = [v.get('started_at') for v in STATUS.values() if v.get('started_at')]
ends = [v.get('ended_at') for v in STATUS.values() if v.get('ended_at')]
N['capture_first'] = min(starts) if starts else '?'
N['capture_last'] = max(ends) if ends else '?'
if starts and ends:
    _iso = lambda x: datetime.datetime.fromisoformat(x.replace('Z', '+00:00'))
    N['capture_span_min'] = round((_iso(max(ends)) - _iso(min(starts))).total_seconds() / 60)
N['playwright'] = ', '.join(sorted({v.get('playwright', '') for v in STATUS.values() if v.get('playwright')}))
N['chromium'] = ', '.join(sorted({v.get('browser_version', '') for v in STATUS.values() if v.get('browser_version')}))
N['n_pre_steps'] = sum(1 for s in SITES if s.get('pre_steps'))
N['n_networkidle_miss'] = sum(1 for r in SM if r.get('networkidle_r1') in ('0', 'false', 'False'))
N['networkidle_miss_sites'] = ', '.join(r['site_id'] for r in SM if r.get('networkidle_r1') in ('0', 'false', 'False'))
N['n_no_skeleton'] = sum(1 for r in SM if r['sk_rules'] == 'none')
N['no_skeleton_sites'] = ', '.join(r['site_id'] for r in SM if r['sk_rules'] == 'none')
N['n_skeleton_fallback'] = sum(1 for r in SM if r['sk_rules'].startswith('fallback'))
elems = [fnum(r['elements']) for r in SM]
N['elements_median'] = f'{med(elems):g}'
N['elements_min'] = f'{min(elems):g}'
N['elements_max'] = f'{max(elems):g}'
N['n_small_pages'] = sum(1 for e in elems if e < 100)
N['small_pages'] = ', '.join(f"{r['site_id']}({r['elements']})" for r in sorted(SM, key=lambda r: fnum(r['elements'])) if fnum(r['elements']) < 100)
N['n_dedup_shared'] = sum(1 for d in DEDUP if d['input_site_id'] != d['measured_site_id'])
N['dedup_shared'] = '; '.join(f"{d['input_site_id']}→{d['measured_site_id']}" for d in DEDUP if d['input_site_id'] != d['measured_site_id'])
N['n_shadow_sites'] = sum(1 for r in SM if fnum(r['open_shadow_roots']) and fnum(r['open_shadow_roots']) > 0)
N['n_iframe_sites'] = sum(1 for r in SM if fnum(r['iframes']) and fnum(r['iframes']) > 0)
N['n_cdp_ax'] = sum(1 for r in SM if r['ax_method'] == 'cdp')

# ---------------------------------------------------------------------------
# 1. rankings
# ---------------------------------------------------------------------------
RK = rcsv(P('data', 'rankings.csv'))
RKA = rcsv(P('data', 'rankings_all.csv'))
rows = []
for cat in 'ABC':
    for r in sorted([x for x in RK if x['category'] == cat], key=lambda x: int(x['rank'])):
        mark = '边界组（第 11）' if r['rank'] == '11' else ''
        src = 'GitHub 搜索 API' if 'GitHub search' in r['star_source'] else r['star_source']
        mono = '整仓库' if 'whole repository' in r['notes'] or 'monorepo' in r['notes'].lower() else ''
        rows.append([cat, r['rank'], r['package'], fmt_int(r['downloads_last_month']), fmt_int(r['stars']) if r['stars'].isdigit() else r['stars'],
                     f"{r['github_repo']}（{src}{'，' + mono if mono else ''}）", '是' if r['added_by_agent'] == 'yes' else '', mark])
write_table('t1_rankings', ['类', '名次', '包', 'npm 月下载（2026-11-10~12-09）', 'GitHub star', 'star 来源仓库', 'agent 补充项', '备注'], rows)
N['dl_window'] = f"{RK[0]['dl_start']} ~ {RK[0]['dl_end']}"
for r in RK:
    N[f"rank_{r['package'].replace('@', '').replace('/', '_')}"] = int(r['rank'])
_d0 = datetime.date.fromisoformat(RK[0]['dl_start'])
_d1 = datetime.date.fromisoformat(RK[0]['dl_end'])
N['dl_window_days'] = (_d1 - _d0).days + 1  # npm's last-month window includes both ends
# excluded packages: where they would rank if counted (inserted alone among the counted packages of their category)
rows = []
n_excl = Counter()
for cat in 'ABC':
    counted = sorted([int(x['downloads_last_month']) for x in RKA if x['category'] == cat and x['status'] in ('top10', 'not_top10') and x['downloads_last_month'].isdigit()], reverse=True)
    for x in RKA:
        if x['category'] != cat or not x['status'].startswith('excluded'):
            continue
        n_excl[cat] += 1
        if not x['downloads_last_month'].isdigit():
            continue
        d = int(x['downloads_last_month'])
        wr = 1 + sum(1 for v in counted if v > d)
        key = x['package'].replace('@', '').replace('/', '_')
        N[f'excl_rank_{key}'] = wr
        N[f'excl_dl_{key}'] = fmt_int(d)
        if wr <= 11:
            rows.append([cat, wr, x['package'], fmt_int(d), x['status'].split(':', 1)[1].strip()[:160]])
rows.sort(key=lambda r: (r[0], r[1]))
write_table('t1c_excluded', ['类', '若计入的名次', '包', 'npm 月下载', '排除理由（rankings_all.csv status 列，截断到 160 字）'], rows,
            note='只列「若单独计入，名次会在前 11」的被排除包；名次 = 只把这一个包放回该类已计入的包里按下载量排序（其他被排除的包仍不计）。全部被排除的包及理由见 data/rankings_all.csv（status 以 excluded: 开头）。')
N['n_excluded_total'] = sum(n_excl.values())
N['n_excluded_would_top11'] = len(rows)
N['rank_fetch_first'] = min(r['fetched_at_utc'] for r in RKA if r['fetched_at_utc'])
N['rank_fetch_last'] = max(r['fetched_at_utc'] for r in RKA if r['fetched_at_utc'])
N['n_rank_candidates'] = len(RKA)

# user candidate list (scripts/rankings/candidates.py, origin "user"), parsed without executing it
src = open(P('scripts', 'rankings', 'candidates.py'), encoding='utf-8').read()
user = defaultdict(list)
for node in ast.walk(ast.parse(src)):
    if isinstance(node, ast.Call) and getattr(node.func, 'id', '') == 'add' and len(node.args) >= 3:
        try:
            cat = ast.literal_eval(node.args[0])
            origin = ast.literal_eval(node.args[2])
        except Exception:
            continue
        a1 = node.args[1]
        if origin != 'user':
            continue
        if isinstance(a1, ast.Call) and isinstance(a1.func, ast.Attribute) and a1.func.attr == 'split':
            pkgs = ast.literal_eval(a1.func.value).split()
        else:
            pkgs = ast.literal_eval(a1)
        user[cat] += pkgs
rka = {(r['category'], r['package']): r for r in RKA}
rows = []

def is_dep(r):  # rankings_all.csv `deprecated` holds npm's deprecation message, or no / NA
    return (r.get('deprecated') or '').strip() not in ('', 'no', 'NA')

for cat in 'ABC':
    for p in user[cat]:
        r = rka.get((cat, p))
        if not r:
            rows.append([cat, p, '–', '–', '未在 rankings_all.csv'])
            continue
        stt = r['status']
        rank_in = next((x['rank'] for x in RK if x['category'] == cat and x['package'] == p), None)
        if stt == 'top10':
            res = f'入选前 10（第 {rank_in}）'
        elif rank_in == '11':
            res = '边界组（第 11）'
        elif stt.startswith('excluded'):
            res = '排除：' + stt.split(':', 1)[1][:80]
        else:
            res = '落选（下载量排名在 10 名外）'
        dep = '；npm 标 deprecated（' + r['deprecated'][:60] + '）' if is_dep(r) else ''
        last = f"；最近发布 {r['last_publish']}" if r['last_publish'] and r['last_publish'] < '2025-01-01' else ''
        dl = fmt_int(r['downloads_last_month']) if r['downloads_last_month'].isdigit() else r['downloads_last_month']
        rows.append([cat, p, dl, res + dep + last, r['notes'][:90]])
write_table('t1b_user_candidates', ['类', '用户候选', '月下载', '结果', '备注（rankings_all.csv notes 摘录）'], rows)
N['n_user_candidates'] = sum(len(v) for v in user.values())
N['n_user_in_top10'] = sum(1 for cat in 'ABC' for p in user[cat] if rka.get((cat, p), {}).get('status') == 'top10')
N['agent_added_top10'] = '、'.join(f"{r['package']}（{r['category']}）" for r in RK if r['added_by_agent'] == 'yes' and r['rank'] != '11')
N['n_agent_added_top10'] = sum(1 for r in RK if r['added_by_agent'] == 'yes' and r['rank'] != '11')
N['user_dropped'] = '、'.join(f"{p}（{cat}）" for cat in 'ABC' for p in user[cat] if rka.get((cat, p), {}).get('status') not in ('top10',) and not any(x['package'] == p and x['rank'] == '11' for x in RK))
N['n_headless_c_top10'] = sum(1 for r in RK if r['category'] == 'C' and r['rank'] != '11' and r['package'] in ('@radix-ui/react-dialog', '@base-ui/react', '@headlessui/react', 'react-aria-components', '@kobalte/core', '@headlessui/vue', 'reka-ui'))
N['deprecated_candidates'] = '、'.join(f"{r['package']}（{r['category']}）" for r in RKA if is_dep(r))
N['n_deprecated_candidates'] = sum(1 for r in RKA if is_dep(r))

# ---------------------------------------------------------------------------
# 2. sample tables
# ---------------------------------------------------------------------------
POOL_SOURCE = {  # from logs/sites-*.md (候选来源); categories: official = 官方/社区 showcase 或作品集; github = GitHub 搜索 homepage 兜底
    'react': ('github', 'GitHub topic 搜索（homepage）'), 'next': ('official', 'nextjs.org/showcase + awesome-nextjs'),
    'preact': ('official', 'preactjs.com we-are-using'), 'vue': ('official', 'awesome-vue Apps/Websites'),
    'jquery': ('github', 'GitHub topic 搜索'), '@tanstack/react-start': ('official', 'tanstack.com/showcase'),
    'solid-js': ('official', 'made-in-solid（社区官方作品集）'), 'astro': ('official', 'astro.build/showcase'),
    'svelte': ('mixed', 'svelte.dev 公司 logo（映射到公司首页）+ GitHub 搜索'), 'lit': ('mixed', 'lit.dev who is using + GitHub 搜索'),
    '@angular/core': ('official', 'madewithangular.com（社区）'), 'tailwindcss': ('official', 'tailwindcss.com/showcase'),
    'styled-jsx': ('mixed', 'nextjs.org/showcase + GitHub topic'), 'sass': ('github', 'GitHub topic 搜索'),
    '@emotion/react': ('official', 'emotion 文档 In the Wild + README'), 'goober': ('github', 'GitHub topic 搜索'),
    'styled-components': ('official', 'styled-components.com/showcase'), 'bootstrap': ('official', 'expo.getbootstrap.com'),
    'less': ('github', 'GitHub code search（package.json）'), 'stylus': ('github', 'GitHub code search（package.json）'),
    '@vanilla-extract/css': ('github', 'GitHub code search（package.json）'), 'jss': ('github', 'GitHub code search（package.json）'),
    '@radix-ui/react-dialog': ('official', 'awesome-shadcn-ui'), '@base-ui/react': ('github', 'GitHub 搜索 + package.json 依赖'),
    '@mui/material': ('official', 'MUI 官方 showcase'), '@headlessui/react': ('github', 'GitHub 搜索 + package.json 依赖'),
    'react-aria-components': ('github', 'GitHub 搜索 + package.json 依赖'), '@kobalte/core': ('github', 'GitHub 搜索 + package.json 依赖'),
    'antd': ('github', 'GitHub topic 搜索'), '@mantine/core': ('github', 'GitHub topic 搜索'),
    '@headlessui/vue': ('github', 'GitHub topic 搜索'), 'reka-ui': ('official', 'reka-ui.com/showcase'),
    '@angular/material': ('github', 'GitHub topic 搜索'),
}
ORDER_FILE = {s['expected_tech']: None for s in SITES if s['group'] != 'ADMIN'}
for f in glob.glob(P('data', 'candidates', '*.order.csv')):
    base = os.path.basename(f)[:-len('.order.csv')]
    for t in ORDER_FILE:
        if t.replace('@', '').replace('/', '_') == base:
            ORDER_FILE[t] = f


def reason_cat(rr):
    r = rr.lower()
    if 'tunnel' in r or 'unreachable_via_agent_proxy' in r:
        return '代理不可达'
    if 'library_docs_site' in r or '文档站' in r:
        return '库文档站'
    if 'template_demo' in r:
        return '模板 demo'
    if 'login_wall' in r:
        return '登录墙'
    if re.search(r'http_(4|5)\d\d', r):
        return 'HTTP 4xx/5xx'
    if 'parked' in r or 'suspended' in r or 'rename_notice' in r or '博彩' in r or 'something went wrong' in r:
        return '停放/失效页'
    if 'almost_empty' in r:
        return '近乎空白'
    if 'load_error' in r:
        return '加载错误'
    if 'challenge' in r or 'captcha' in r:
        return '验证码/挑战'
    return '其他'


rows = []
src_count = Counter()
reject_total = Counter()
for t, f in sorted(ORDER_FILE.items(), key=lambda kv: ([x['category'] for x in RK if x['package'] == kv[0]] + ['Z'])[0] + f"{int(next((x['rank'] for x in RK if x['package'] == kv[0]), 99)):02d}"):
    if not f:
        continue
    o = rcsv(f)
    checked = [x for x in o if x.get('eligible') in ('yes', 'no')]
    rej = [x for x in o if x.get('eligible') == 'no']
    rc = Counter(reason_cat(x.get('reject_reason', '')) for x in rej)
    reject_total.update(rc)
    sel = [s for s in SITES if s['expected_tech'] == t and s['role'] == 'production']
    draws = ','.join(re.search(r'draw=(\d+)', s['sampling']).group(1) for s in sel if 'draw=' in s['sampling'])
    sc, sdesc = POOL_SOURCE.get(t, ('?', '?'))
    src_count[sc] += 1
    cat = next((x['category'] for x in RK if x['package'] == t), '?')
    rows.append([cat, t, sdesc, len(o), len(checked), len(rej), '；'.join(f'{k} {v}' for k, v in rc.most_common()) or '–', draws])
write_table('t2_pools', ['类', '技术', '候选来源（据 logs/sites-*.md）', '候选池', '已检查', '剔除', '剔除原因', '选中 draw'], rows)
N['n_pool_official'] = src_count['official']
N['n_pool_github'] = src_count['github']
N['n_pool_mixed'] = src_count['mixed']
N['n_rejected_total'] = sum(reject_total.values())
N['n_rejected_proxy'] = reject_total['代理不可达']
N['rejected_breakdown'] = '、'.join(f'{k} {v}' for k, v in reject_total.most_common())
pools = [int(r[3]) for r in rows]
N['pool_min'] = min(pools)
N['pool_max'] = max(pools)
N['pool_median'] = f'{statistics.median(pools):g}'
N['n_pool_lt15'] = sum(1 for p in pools if p < 15)
admin_pool = next((s['candidate_pool_size'] for s in SITES if s['group'] == 'ADMIN'), '')
N['admin_pool'] = admin_pool
ADMC = rcsv(P('data', 'candidates', 'ADMIN.csv'))
N['admin_csv_rows'] = len(ADMC)
N['admin_csv_min_stars'] = fmt_int(min(int(x['stars']) for x in ADMC if x['stars'].isdigit()))
N['admin_pool_ranked'] = sum(1 for x in ADMC if 'pool_rank' in x['notes'])
N['admin_csv_excluded'] = sum(1 for x in ADMC if x['demo_status'] == 'excluded')
N['admin_csv_rejected'] = sum(1 for x in ADMC if x['demo_status'] == 'rejected')

rows = []
for s in sorted(SM, key=lambda r: (['A', 'B', 'C', 'ADMIN'].index(r['group']), r['site_id'])):
    inp = next((x for x in SITES if x['site_id'] == s['site_id']), {})
    rows.append([s['site_id'], s['url'], s['group'], s['expected_tech_all'], s['role'], inp.get('sampling', ''), inp.get('candidate_pool_size', ''),
                 s['tech_detected'] or '（无）', s['run3_status'], s['elements'], s['pg_it_visible'], '有' if inp.get('pre_steps') else ''])
write_table('t2_sample_list', ['site_id', 'URL', '组', '预期技术', '角色', '抽样', '候选池', '运行时检测（tech_detected）', 'run3', '元素数', '可见交互元素', 'pre_steps'], rows)

# expected vs detected (mapping MAP from scripts/measure/qa.py, parsed with ast)
qsrc = open(P('scripts', 'measure', 'qa.py'), encoding='utf-8').read()
MAP = None
for node in ast.parse(qsrc).body:
    if isinstance(node, ast.Assign) and any(getattr(t, 'id', '') == 'MAP' for t in node.targets):
        MAP = ast.literal_eval(node.value)
match = mism = undet = 0
mism_rows = []
for sid, m in SMD.items():
    det = set(filter(None, m['tech_detected'].split(';')))
    for e in m['expected_tech_all'].split(';'):
        req = MAP.get(e, 'UNMAPPED')
        if req is None:
            undet += 1
            continue
        if req == 'NOFW':
            if m.get('tech_framework'):
                mism += 1
                mism_rows.append([sid, m['role'], e, m['tech_detected'] or '（无）'])
            else:
                match += 1
            continue
        if req == 'UNMAPPED' or any(not (set(a) & det) for a in req):
            mism += 1
            mism_rows.append([sid, m['role'], e, m['tech_detected'] or '（无）'])
        else:
            match += 1
N['n_expect_match'] = match
N['n_expect_mismatch'] = mism
N['n_expect_undetectable'] = undet
N['n_expect_judged'] = match + mism
N['n_expect_mismatch_prod'] = sum(1 for r in mism_rows if r[1] == 'production')
N['n_expect_judged_prod'] = sum(1 for sid, m in SMD.items() if m['role'] == 'production' for e in m['expected_tech_all'].split(';') if MAP.get(e, 'UNMAPPED') is not None)
write_table('t2_expect_mismatch', ['site_id', '角色', '预期技术', '运行时检测'], mism_rows)
# production mismatches by where the candidate came from: the selected draw's row in data/candidates/<tech>.order.csv.
# GitHub = the notes say the URL came from a GitHub search / repo homepage field / package.json code search;
# everything else (official showcase, community showcase, awesome-* lists, README "in the wild") = showcase/curated list.
def cand_source(site):
    s_in = next((x for x in SITES if x['site_id'] == site), None)
    if not s_in:
        return '?'
    m = re.search(r'draw=(\d+)', s_in['sampling'])
    f = ORDER_FILE.get(s_in['expected_tech'])
    if not m or not f:
        return '?'
    row = next((x for x in rcsv(f) if x['draw'] == m.group(1)), None)
    if not row:
        return '?'
    return 'github' if re.search(r'GitHub (search|homepage|code search|repo)|homepage field of GitHub', row['notes']) else 'curated'
mm_src = Counter()
jd_src = Counter()
for sid, m in SMD.items():
    if m['role'] != 'production':
        continue
    cs = cand_source(sid)
    for e in m['expected_tech_all'].split(';'):
        if MAP.get(e, 'UNMAPPED') is not None:
            jd_src[cs] += 1
for r in mism_rows:
    if r[1] == 'production':
        mm_src[cand_source(r[0])] += 1
for cs in ('curated', 'github', '?'):
    if jd_src[cs] or mm_src[cs]:
        N[f'expect_mismatch_prod_{cs}'] = f'{mm_src[cs]}/{jd_src[cs]}'
N['n_expect_judged_prod_check'] = sum(jd_src.values())
assert sum(jd_src.values()) == N['n_expect_judged_prod'] and sum(mm_src.values()) == N['n_expect_mismatch_prod']

# ---------------------------------------------------------------------------
# 3. class / id shape
# ---------------------------------------------------------------------------
CATS = ['hash', 'library', 'atomic', 'semantic']
CAT_ZH = {'hash': '哈希/生成', 'library': '组件库前缀', 'atomic': '原子类', 'semantic': '语义/其他'}


def cls_cell(sids, scope, kind, cat):
    """median of per-site ratio and pooled ratio; kind inst|uniq."""
    tot_col = f'{scope}_cls_tokens_{kind}'
    num_col = f'{scope}_cls_{cat}_{kind}'
    vals, num, den = [], 0, 0
    for s in sids:
        t = fnum(SMD[s].get(tot_col))
        c = fnum(SMD[s].get(num_col))
        if not t or c is None:
            continue
        vals.append(c / t)
        num += c
        den += t
    return med(vals), (num / den if den else None), len(vals)


def cls_range(sids, scope, kind, cat):
    vals = [fnum(SMD[s].get(f'{scope}_cls_{cat}_{kind}')) / fnum(SMD[s].get(f'{scope}_cls_tokens_{kind}'))
            for s in sids if fnum(SMD[s].get(f'{scope}_cls_tokens_{kind}')) and fnum(SMD[s].get(f'{scope}_cls_{cat}_{kind}')) is not None]
    return (min(vals), max(vals)) if vals else (None, None)


def cls_table(name, rowsets, scope, kind, title_col, with_range=False):
    header = [title_col, 'n（有 class 的站）'] + [f'{CAT_ZH[c]} 中位数（合计）' + ('〔站点最小–最大〕' if with_range else '') for c in CATS]
    rows, csvrows = [], []
    for label, sids in rowsets:
        cells = []
        n = None
        for c in CATS:
            m, pool, n = cls_cell(sids, scope, kind, c)
            cell = f'{pct(m)}（{pct(pool)}）'
            if with_range:
                lo, hi = cls_range(sids, scope, kind, c)
                cell += f'〔{pct(lo)}–{pct(hi)}〕'
            cells.append(cell)
        rows.append([label, n] + cells)
    write_table(name, header, rows)


group_rows = [(GROUP_LABEL[g], GS[g]) for g in ['A', 'B', 'C', 'ADMIN', 'A+B+C', 'ALL']]
GKEY = {'全部': 'ALL', 'A+B+C': 'ABC', 'ADMIN 后台': 'ADMIN', 'ADMIN': 'ADMIN'}  # column label -> numbers.json key suffix
role_rows = [('官网 official', [s for s in SMD if SMD[s]['role'] == 'official']), ('生产站 production', [s for s in SMD if SMD[s]['role'] == 'production']), ('后台 admin', [s for s in SMD if SMD[s]['role'] == 'admin'])]
for scope in ('pg', 'sk'):
    for kind in ('inst', 'uniq'):
        cls_table(f't3_cls_group_{scope}_{kind}', group_rows + role_rows, scope, kind, '分组')

MIN_TECH = 3
tech_rows = []
for catlabel in ('框架', '元框架', '样式', 'UI 库'):
    for t in sorted([t for t in TS if TCAT.get(t) == catlabel], key=lambda t: -len(TS[t])):
        if len(TS[t]) >= MIN_TECH:
            tech_rows.append((f'{t}（{catlabel}，{len(TS[t])} 站）', TS[t]))
tech_rows_all = []
for catlabel in ('框架', '元框架', '样式', 'UI 库'):
    for t in sorted([t for t in TS if TCAT.get(t) == catlabel], key=lambda t: -len(TS[t])):
        tech_rows_all.append((f'{t}（{catlabel}，{len(TS[t])} 站）', TS[t]))
for scope in ('pg', 'sk'):
    for kind in ('inst', 'uniq'):
        cls_table(f't3_cls_tech_{scope}_{kind}', tech_rows, scope, kind, f'运行时检测技术（≥{MIN_TECH} 站）', with_range=True)
        cls_table(f't3_cls_techall_{scope}_{kind}', tech_rows_all, scope, kind, '运行时检测技术（全部）', with_range=True)
N['n_tech_groups_ge3'] = len(tech_rows)
N['tech_n_min'] = min(len(v) for _, v in tech_rows)
N['tech_n_max'] = max(len(v) for _, v in tech_rows)
# per-technology class shares (pg, token instances) for the prose: clst_<tech>_<cat>_{med,pool,n}
for t, sids in TS.items():
    if len(sids) < MIN_TECH:
        continue
    for c in CATS:
        m, pool, n = cls_cell(sids, 'pg', 'inst', c)
        N[f'clst_{t}_{c}_med'] = pct(m)
        N[f'clst_{t}_{c}_pool'] = pct(pool)
    N[f'clst_{t}_n'] = n
N['n_tech_groups_all'] = len(tech_rows_all)
# cross-check against the measurement agent's own per-tech / per-group summaries (results/by_tech.csv, by_group.csv;
# their `sites` column is truncated, so membership comes from TS / GS here and only n / median / min / max are compared)
def _cmp_summary(path, key, members):
    ok = bad = 0
    for r in rcsv(path):
        sids = members.get(r[key])
        if sids is None or not re.fullmatch(r'pg_cls_(hash|library|atomic|semantic)_inst_ratio', r['metric']) or r['median'] in ('', 'NA'):
            continue
        vals = [v for v in (fnum(SMD[x][r['metric']]) for x in sids) if v is not None]
        same = (len(vals) == int(r['n']) and abs(statistics.median(vals) - float(r['median'])) < 1e-3
                and abs(min(vals) - float(r['min'])) < 1e-3 and abs(max(vals) - float(r['max'])) < 1e-3)
        ok, bad = ok + same, bad + (not same)
    return ok, bad
_ok1, _bad1 = _cmp_summary(P('results', 'by_tech.csv'), 'tech', {t: v for t, v in TS.items()})
_ok2, _bad2 = _cmp_summary(P('results', 'by_group.csv'), 'group', {g: GS[g] for g in ('A', 'B', 'C', 'ADMIN', 'ALL')})
N['bytech_check'] = f'{_ok1}/{_ok1 + _bad1}'
N['bygroup_check'] = f'{_ok2}/{_ok2 + _bad2}'

# headline class numbers
for scope in ('pg', 'sk'):
    for kind in ('inst', 'uniq'):
        for c in CATS:
            m, pool, n = cls_cell(GS['ALL'], scope, kind, c)
            N[f'cls_{scope}_{kind}_{c}_med'] = pct(m)
            N[f'cls_{scope}_{kind}_{c}_pool'] = pct(pool)
            m, pool, n = cls_cell(GS['ADMIN'], scope, kind, c)
            N[f'cls_{scope}_{kind}_{c}_med_ADMIN'] = pct(m)
            N[f'cls_{scope}_{kind}_{c}_pool_ADMIN'] = pct(pool)
            m, pool, n = cls_cell(GS['A+B+C'], scope, kind, c)
            N[f'cls_{scope}_{kind}_{c}_med_ABC'] = pct(m)
            N[f'cls_{scope}_{kind}_{c}_pool_ABC'] = pct(pool)
N['n_cls_sites'] = cls_cell(GS['ALL'], 'pg', 'inst', 'hash')[2]
N['n_sk_cls_sites'] = cls_cell(GS['ALL'], 'sk', 'inst', 'hash')[2]
N['n_sites_hash_gt0'] = sum(1 for s in SMD if (fnum(SMD[s]['pg_cls_hash_inst']) or 0) > 0)
N['n_sites_hash_gt50'] = sum(1 for s in SMD if (fnum(SMD[s]['pg_cls_hash_inst_ratio']) or 0) > 0.5)
N['n_sites_atomic_gt50'] = sum(1 for s in SMD if (fnum(SMD[s]['pg_cls_atomic_inst_ratio']) or 0) > 0.5)
N['n_sites_atomic_gt50_tw'] = sum(1 for s in SMD if (fnum(SMD[s]['pg_cls_atomic_inst_ratio']) or 0) > 0.5 and s in set(TS.get('tailwind', [])))
N['n_sites_library_gt0'] = sum(1 for s in SMD if (fnum(SMD[s]['pg_cls_library_inst']) or 0) > 0)

# robustness of the class shares: Prism (library:prism, element-level rule a5 in scripts/measure/README.md §11)
# counted as semantic instead of library, and how much the largest single site moves the pooled share
def run1_subrules(sid, scope):
    return ((((AN.get(sid) or {}).get('runs') or {}).get('run1') or {}).get(scope) or {}).get('cls', {}).get('subrules', {}) or {}


for scope, ascope in (('pg', 'page'), ('sk', 'skel')):
    prism = {s: run1_subrules(s, ascope).get('library:prism', 0) for s in SMD}
    prism = {s: v for s, v in prism.items() if v}
    N[f'prism_{scope}_sites'] = len(prism)
    N[f'prism_{scope}_inst'] = fmt_int(sum(prism.values()))
    N[f'prism_{scope}_site_list'] = '、'.join(f'{s} {fmt_int(v)}' for s, v in sorted(prism.items(), key=lambda x: -x[1]))
    for gl, sids in (('ALL', GS['ALL']), ('ADMIN', GS['ADMIN'])):
        sfx = '' if gl == 'ALL' else '_ADMIN'
        for c in ('library', 'semantic'):
            vals, num, den = [], 0, 0
            for s in sids:
                t = fnum(SMD[s].get(f'{scope}_cls_tokens_inst'))
                v = fnum(SMD[s].get(f'{scope}_cls_{c}_inst'))
                if not t or v is None:
                    continue
                p = prism.get(s, 0)
                v = v - p if c == 'library' else v + p
                vals.append(v / t)
                num += v
                den += t
            N[f'cls_{scope}_inst_{c}_med_noprism{sfx}'] = pct(med(vals))
            N[f'cls_{scope}_inst_{c}_pool_noprism{sfx}'] = pct(num / den if den else None)
    if scope == 'pg':
        prism_pg = prism

rows = []
tot_all = sum(fnum(SMD[s]['pg_cls_tokens_inst']) or 0 for s in SMD)
for c in CATS:
    m, pool, n = cls_cell(GS['ALL'], 'pg', 'inst', c)
    cnum = {s: fnum(SMD[s][f'pg_cls_{c}_inst']) or 0 for s in SMD}
    ctot = sum(cnum.values())
    top = max(cnum, key=lambda s: cnum[s])
    # leave-one-out: the single site whose removal moves the pooled share the most
    loo = []
    for s in SMD:
        den = tot_all - (fnum(SMD[s]['pg_cls_tokens_inst']) or 0)
        loo.append((abs((ctot - cnum[s]) / den - pool), s, (ctot - cnum[s]) / den))
    _, loo_s, loo_v = max(loo)
    alt_m = N.get(f'cls_pg_inst_{c}_med_noprism', pct(m))
    alt_p = N.get(f'cls_pg_inst_{c}_pool_noprism', pct(pool))
    rows.append([CAT_ZH[c], n, pct(m), pct(pool), alt_m, alt_p, f'{top} {fmt_int(cnum[top])}（{pct(cnum[top] / ctot if ctot else None)}）',
                 f'去掉 {loo_s} → {pct(loo_v)}'])
    N[f'cls_pg_inst_{c}_top_site'] = top
    N[f'cls_pg_inst_{c}_top_share'] = pct(cnum[top] / ctot if ctot else None)
    N[f'cls_pg_inst_{c}_loo_site'] = loo_s
    N[f'cls_pg_inst_{c}_loo_pool'] = pct(loo_v)
# share of all class-token instances that sit on Tailwind-detected sites (who drives the pooled atomic share)
tw = set(TS.get('tailwind', []))
tw_tok = sum(fnum(SMD[s]['pg_cls_tokens_inst']) or 0 for s in tw)
tw_atom = sum(fnum(SMD[s]['pg_cls_atomic_inst']) or 0 for s in tw)
all_atom = sum(fnum(SMD[s]['pg_cls_atomic_inst']) or 0 for s in SMD)
N['cls_tw_sites'] = len(tw)
N['cls_tw_token_share'] = pct(tw_tok / tot_all if tot_all else None)
N['cls_tw_atomic_share'] = pct(tw_atom / all_atom if all_atom else None)
write_table('t3_cls_robustness', ['类别（全页，token 实例）', 'n 站', '站点中位数', '合计', '中位数（Prism 算语义）', '合计（Prism 算语义）',
                                  '分子最大的站（占该类全部实例）', '去掉 1 个站对合计影响最大'], rows,
            note=f'Prism 语法高亮类（`token keyword` 等，规则 a5，归 library:prism）出现在 {len(prism_pg)} 个站，共 {fmt_int(sum(prism_pg.values()))} 个实例：'
                 + '、'.join(f'{s} {fmt_int(v)}' for s, v in sorted(prism_pg.items(), key=lambda x: -x[1]))
                 + '。「Prism 算语义」= 把这些实例从 library 挪回 semantic（规则修改前的归法），hash、atomic 不受影响。来源：raw/<site>/analysis.json → runs.run1.page.cls.subrules、results/site_metrics.csv。')

# hash sub-rules (analysis.json page.cls.subrules, top 40 per site)
sub_inst, sub_sites = Counter(), Counter()
for sid, an in AN.items():
    subs = (((an.get('runs') or {}).get('run1') or {}).get('page') or {}).get('cls', {}).get('subrules', {})
    for k, v in subs.items():
        if k.startswith('hash:'):
            sub_inst[k[5:]] += v
            sub_sites[k[5:]] += 1
tot_hash = sum(fnum(SMD[s]['pg_cls_hash_inst']) or 0 for s in SMD)
rows = [[k, fmt_int(v), pct(v / tot_hash if tot_hash else None), sub_sites[k]] for k, v in sub_inst.most_common()]
write_table('t3_hash_subrules', ['hash 子规则', 'token 实例数（全页 run1）', '占全部 hash 实例', '出现站点数'], rows,
            note='来源：raw/<site>/analysis.json → runs.run1.page.cls.subrules（每站只保留前 40 个子规则，长尾可能漏计）。')
N['n_hash_subrules'] = len(sub_inst)

# id shape
def id_row(label, sids, scope, with_range=False):
    wid, el, auto, vals_has, vals_auto = 0, 0, 0, [], []
    sites_any_id = sites_auto = 0
    for s in sids:
        w = fnum(SMD[s].get(f'{scope}_id_with_id')) or 0
        e = fnum(SMD[s].get('elements' if scope == 'pg' else 'sk_elements')) or 0
        a = fnum(SMD[s].get(f'{scope}_id_auto')) or 0
        if e:
            vals_has.append(w / e)
        if w:
            vals_auto.append(a / w)
            sites_any_id += 1
        if a:
            sites_auto += 1
        wid += w
        el += e
        auto += a
    rng = lambda v, d: f'〔{pct(min(v), d)}–{pct(max(v), d)}〕' if (with_range and v) else ''
    return [label, len(sids), f'{pct(med(vals_has), 2)}（{pct(wid / el if el else None, 2)}）' + rng(vals_has, 2), f'{sites_any_id}/{len(sids)}',
            f'{pct(med(vals_auto))}（{pct(auto / wid if wid else None)}）' + rng(vals_auto, 1), f'{sites_auto}/{len(sids)}', fmt_int(wid), fmt_int(auto)]


for scope in ('pg', 'sk'):
    hdr = ['分组', '站点数', '带 id 元素占全部元素 中位数（合计）', '有 id 的站', '自动 id 占带 id 元素 中位数（合计）', '有自动 id 的站', '带 id 元素合计', '自动 id 合计']
    write_table(f't3_id_group_{scope}', hdr, [id_row(l, s, scope) for l, s in group_rows + role_rows])
    write_table(f't3_id_tech_{scope}', [h + ('〔站点最小–最大〕' if '中位数' in h else '') for h in hdr], [id_row(l, s, scope, with_range=True) for l, s in tech_rows],
                note='最小–最大：该技术各站点比例的范围；「自动 id 占比」只在有 id 的站上计算。站点级明细见 results/by_tech.csv（测量脚本输出）与 results/site_metrics.csv。')
for g in ('A', 'B', 'C', 'ADMIN'):
    r = id_row(g, GS[g], 'pg')
    N[f'id_auto_medpool_{g}'] = r[4]
    N[f'id_auto_nhas_{g}'] = int(r[3].split('/')[0])  # the auto-id share's median is taken over sites that have any id
for t, sids in TS.items():
    if len(sids) >= MIN_TECH:
        r = id_row(t, sids, 'pg')
        N[f'id_auto_medpool_tech_{t}'] = r[4]
        N[f'id_auto_n_tech_{t}'] = len(sids)
r = id_row('ALL', GS['ALL'], 'pg')
N['id_has_med'], N['id_sites_any'], N['id_auto_med_pool'], N['id_sites_auto'] = r[2], r[3], r[4], r[5]
N['id_total'], N['id_auto_total'] = r[6], r[7]

auto_ids, auto_sites = Counter(), Counter()
for s in SMD:
    for part in SMD[s]['pg_id_auto_rules'].split(';'):
        part = part.strip()
        if not part:
            continue
        k, v = part.rsplit('=', 1)
        auto_ids[k] += int(v)
        auto_sites[k] += 1
rows = [[k, auto_sites[k], fmt_int(v)] for k, v in auto_ids.most_common()]
for k, v in auto_ids.items():
    kk = re.sub(r'[^A-Za-z0-9]+', '_', k).strip('_')
    N[f'idrule_{kk}_sites'] = auto_sites[k]
    N[f'idrule_{kk}_n'] = fmt_int(v)
write_table('t3_id_auto_rules', ['自动 id 子规则（scripts/measure/README.md R5）', '出现站点数', 'id 数（全页 run1）'], rows)
N['useid_colon_sites'] = auto_sites.get('react-useid-colon(18-19.0)', 0)
N['useid_guillemet_sites'] = auto_sites.get('react-useid-guillemet(19.1)', 0)
N['useid_underscore_sites'] = auto_sites.get('react-useid-underscore(19.2+)', 0)
N['n_react_sites'] = len(TS.get('react', []))
vh = Counter()
for s in TS.get('react', []):
    m = re.search(r'react=([^;]+)', SMD[s]['tech_versions'])
    vh[m.group(1).strip() if m else '?'] += 1
VH_ZH = {'>=17 (useId format not observed)': '≥17（页面上没有 useId 格式的 id，无法细分）', '>=19.2': '≥19.2', '18.x-19.0': '18.x–19.0', '<=16': '≤16'}
N['react_version_hints'] = '；'.join(f'{VH_ZH.get(k, k)} {v} 站' for k, v in vh.most_common())
N['n_react_ge17_unobserved'] = vh.get('>=17 (useId format not observed)', 0)

# wider React-version inference (extract.mjs useid_formats.csv): useId strings anywhere in id / class / id-referencing
# attributes of run1, also embedded in a library prefix (`radix-_R_92q6l_`, `headlessui-menu-button-:R1sjm:`, `css-var-_r_0_`)
UF = {r['site_id']: r for r in rcsv(os.path.join(EXT, 'useid_formats.csv'))}
FMT_VER = [('underscore', '≥19.2（`_r_0_`）'), ('guillemet', '19.1（`«r0»`）'), ('colon', '18.x–19.0（`:r0:`）')]
def wide_hint(s):
    u = UF.get(s)
    if not u:
        return '无数据'
    hits = [z for f, z in FMT_VER if int(u[f])]
    if not hits:
        return '≤16（沿用测量脚本的推断）' if re.search(r'react=<=16', SMD[s]['tech_versions']) else '≥17 但页面上找不到 useId 字符串，无法细分'
    return hits[0] if len(hits) == 1 else '多种格式并存（' + '、'.join(hits) + '）'
wh = Counter(wide_hint(s) for s in TS.get('react', []))
N['react_version_hints_wide'] = '；'.join(f'{k} {v} 站' for k, v in wh.most_common())
N['n_react_unobs_wide'] = wh.get('≥17 但页面上找不到 useId 字符串，无法细分', 0)
unobs = [s for s in TS.get('react', []) if re.search(r'react=>=17 \(useId format not observed\)', SMD[s]['tech_versions'])]
emb = [s for s in unobs if UF.get(s) and any(int(UF[s][f]) for f, _ in FMT_VER)]
N['n_react_unobs_embedded'] = len(emb)
N['react_unobs_embedded_sites'] = '、'.join(f"{s}（{UF[s]['examples'].split(' ')[0]}）" for s in sorted(emb))
rows = [[s, re.search(r'react=([^;]+)', SMD[s]['tech_versions']).group(1).strip() if re.search(r'react=([^;]+)', SMD[s]['tech_versions']) else '?',
         wide_hint(s), UF[s]['in_id'], UF[s]['in_class'], UF[s]['in_idref'], UF[s]['examples']] for s in sorted(TS.get('react', []))]
write_table('t3_react_useid', ['site_id（检测到 React）', '测量脚本的版本推断（只看整个 id 是否为 useId）', '放宽后的推断（id / class / 引用属性中任意位置的 useId 片段）',
                               '含 useId 的 id 数', '含 useId 的 class token 数', '含 useId 的引用属性数', '例子'], rows,
            note='来源：_extract/useid_formats.csv（extract.mjs 扫描 run1 全部元素，含不可见元素）。格式与 React 版本的对应见 scripts/measure/README.md R5（由 react-dom 源码与 experiments/02-auto-id 实测确认）。页面上同时出现多种格式时，可能是页面内嵌了不同版本 React 构建的组件，或者一部分字符串是缓存的旧 HTML，无法据此断定版本。')

# ---------------------------------------------------------------------------
# 4. refresh / SPA stability (analysis.json numerators/denominators)
# ---------------------------------------------------------------------------
ST_METRICS = [  # (label, rate key, pairs key)
    ('id 变化（全部 id）', 'id_change_rate', 'id_pairs'),
    ('  其中自动 id', 'id_auto_change_rate', 'id_auto_pairs'),
    ('  其中非自动 id', 'id_semantic_change_rate', 'id_semantic_pairs'),
    ('class：元素级（token 集合有差异）', 'class_elem_change_rate', 'class_pairs'),
    ('class token（全部）', 'class_token_change_rate', None),
    ('  哈希/生成类 token', 'class_hash_token_change_rate', 'class_hash_token_pairs'),
    ('  组件库前缀类 token', 'class_library_token_change_rate', 'class_library_token_pairs'),
    ('  原子类 token', 'class_atomic_token_change_rate', 'class_atomic_token_pairs'),
    ('  语义类 token', 'class_semantic_token_change_rate', 'class_semantic_token_pairs'),
    ('aria-*：元素级', 'aria_elem_change_rate', 'aria_pairs'),
    ('data-*：元素级', 'data_elem_change_rate', 'data_pairs'),
    ('data-v-*：元素级', 'datav_elem_change_rate', 'datav_pairs'),
    ('可访问名称（交互元素）', 'name_change_rate', 'name_pairs'),
]
SET_KEY = {'pgi': 'page_inter', 'ski': 'skel_inter', 'sk': 'skel_all'}
SET_ZH = {'pgi': '全页可见交互元素', 'ski': '骨架内可见交互元素', 'sk': '骨架内全部元素'}


def st_agg(sids, cmp, setk, rate, pairs):
    vals, num, den, pos, n = [], 0, 0, 0, 0
    for s in sids:
        d = ((AN[s].get('stability') or {}).get(cmp) or {}).get(SET_KEY[setk])
        if not d:
            continue
        if pairs is None:  # class token: sum over categories
            pp = sum(d.get(f'class_{c}_token_pairs') or 0 for c in CATS)
            nn = sum(round((d.get(f'class_{c}_token_change_rate') or 0) * (d.get(f'class_{c}_token_pairs') or 0)) for c in CATS)
        else:
            pp = d.get(pairs) or 0
            nn = round((d.get(rate) or 0) * pp)
        if pp <= 0:
            continue
        n += 1
        vals.append(nn / pp)
        num += nn
        den += pp
        if nn > 0:
            pos += 1
    return {'n': n, 'median': med(vals), 'pooled': (num / den if den else None), 'num': num, 'den': den, 'pos': pos}


def st_table(name, cmp, sids_rows, setk):
    hdr = ['指标（' + SET_ZH[setk] + '）'] + [f'{lab}：中位数 / 合计（变化/配对） / 有变化站' for lab, _ in sids_rows]
    rows = []
    for label, rate, pairs in ST_METRICS:
        row = [label]
        for _, sids in sids_rows:
            a = st_agg(sids, cmp, setk, rate, pairs)
            row.append('–' if not a['n'] else f"{pct(a['median'])} / {pct(a['pooled'], 2)}（{fmt_int(a['num'])}/{fmt_int(a['den'])}） / {a['pos']}/{a['n']}")
        rows.append(row)
    write_table(name, hdr, rows)


st_groups = [('全部', GS['ALL']), ('ADMIN', GS['ADMIN']), ('A+B+C', GS['A+B+C'])]
for cmp, tag in (('r1_r2', 'st12'), ('r1_r3', 'st13')):
    for setk in ('pgi', 'ski', 'sk'):
        st_table(f't4_{tag}_{setk}', cmp, st_groups, setk)
for cmp, tag in (('r1_r2', 'st12'), ('r1_r3', 'st13')):
    for setk in ('pgi', 'sk'):
        for label, rate, pairs in ST_METRICS:
            a = st_agg(GS['ALL'], cmp, setk, rate, pairs)
            key = f'{tag}_{setk}_{rate.replace("_change_rate", "")}'
            N[key + '_med'] = pct(a['median'])
            N[key + '_pool'] = pct(a['pooled'], 2)
            N[key + '_frac'] = f"{fmt_int(a['num'])}/{fmt_int(a['den'])}"
            N[key + '_pos'] = f"{a['pos']}/{a['n']}"
            N[key + '_n'] = a['n']
            a = st_agg(GS['ADMIN'], cmp, setk, rate, pairs)
            N[key + '_pos_ADMIN'] = f"{a['pos']}/{a['n']}"
            N[key + '_frac_ADMIN'] = f"{fmt_int(a['num'])}/{fmt_int(a['den'])}"


# align ratios, aria snapshot diff, refs
def simple_agg(sids, getter):
    vals = [getter(s) for s in sids]
    vals = [v for v in vals if v is not None]
    return vals


def ratio_line(label, sids, cmp_key, sub, numk, denk_fn, mode='change'):
    vals, num, den, pos, n = [], 0, 0, 0, 0
    for s in sids:
        d = (AN[s].get('stability') or {}).get(cmp_key)
        if cmp_key != 'r3_roundtrip_refs':
            d = (d or {}).get(sub)
        if not d:
            continue
        nn, dd = numk(d), denk_fn(d)
        if nn is None or not dd:
            continue
        n += 1
        vals.append(nn / dd)
        num += nn
        den += dd
        if (mode == 'change' and nn > 0) or (mode == 'same' and nn == dd):
            pos += 1
    return {'n': n, 'median': med(vals), 'pooled': num / den if den else None, 'num': num, 'den': den, 'pos': pos}


rows = []
SNAP = [  # (label, analysis.json sub-key, numerator, denominator, mode, site-count label, numbers.json key id)
    ('ariaSnapshot 行级变化（编辑行/两边行数和）', 'aria_diff', lambda d: d.get('edits'), lambda d: (d.get('lines_a') or 0) + (d.get('lines_b') or 0), 'change', '有变化站', 'aria_diff'),
    ('AI 快照 ref：对齐节点中 ref 相同', 'ai_refs', lambda d: round((d.get('same_ref_ratio') or 0) * (d.get('matched') or 0)), lambda d: d.get('matched'), 'same', '全部相同站', 'ref_same'),
    ('AI 快照 ref：交互角色节点中 ref 相同', 'ai_refs', lambda d: round((d.get('interactive_same_ref_ratio') or 0) * (d.get('interactive_matched') or 0)), lambda d: d.get('interactive_matched'), 'same', '全部相同站', 'ref_same_inter'),
    ('AI 快照节点对齐率（role|name|url）', 'ai_refs', lambda d: d.get('matched'), lambda d: d.get('refs_a'), 'same', '全部对齐站', 'ref_align'),
    ('交互元素对齐率（tag|text|href）', 'page_inter', lambda d: d.get('matched'), lambda d: d.get('n_a'), 'same', '全部对齐站', 'inter_align'),
    ('骨架元素对齐率', 'skel_all', lambda d: d.get('matched'), lambda d: d.get('n_a'), 'same', '全部对齐站', 'skel_align'),
]
GL_KEY = {'全部': 'ALL', 'ADMIN': 'ADMIN', 'A+B+C': 'ABC'}
for cmp, cname in (('r1_r2', 'run1↔run2（刷新）'), ('r1_r3', 'run1↔run3（SPA 往返后，新会话）')):
    for label, sub, nf, df, mode, poslabel, kid in SNAP:
        for gl, sids in st_groups:
            a = ratio_line(label, sids, cmp, sub, nf, df, mode)
            rows.append([cname, label, gl, a['n'], pct(a['median']), f"{pct(a['pooled'], 2)}（{fmt_int(a['num'])}/{fmt_int(a['den'])}）", f"{poslabel} {a['pos']}/{a['n']}"])
            key = f"snap_{cmp}_{kid}_{GL_KEY.get(gl, gl)}"
            N[key + '_med'] = pct(a['median'])
            N[key + '_pool'] = pct(a['pooled'], 2)
            N[key + '_frac'] = f"{fmt_int(a['num'])}/{fmt_int(a['den'])}"
            N[key + '_pos'] = f"{a['pos']}/{a['n']}"
for label, sub, nf, df, mode, poslabel, kid in SNAP[1:3]:
    for gl, sids in st_groups:
        a = ratio_line(label, sids, 'r3_roundtrip_refs', None, nf, df, mode)
        rows.append(['run3 同一会话：导航前快照↔往返后快照', label, gl, a['n'], pct(a['median']), f"{pct(a['pooled'], 2)}（{fmt_int(a['num'])}/{fmt_int(a['den'])}）", f"{poslabel} {a['pos']}/{a['n']}"])
        key = f"snap_rt_{kid}_{GL_KEY.get(gl, gl)}"
        N[key + '_med'] = pct(a['median'])
        N[key + '_pool'] = pct(a['pooled'], 2)
        N[key + '_frac'] = f"{fmt_int(a['num'])}/{fmt_int(a['den'])}"
        N[key + '_pos'] = f"{a['pos']}/{a['n']}"
write_table('t4_snapshot_refs', ['比较', '指标', '分组', 'n', '中位数', '合计', '站点'], rows)
# per-site refresh alignment of visible interactive elements in the ADMIN group (which sites pull the group rate down)
for s in GS['ADMIN']:
    pi = (((AN.get(s) or {}).get('stability') or {}).get('r1_r2') or {}).get('page_inter') or {}
    ad = (((AN.get(s) or {}).get('stability') or {}).get('r1_r2') or {}).get('aria_diff') or {}
    N[f'align12_pgi_{s}'] = f"{pi.get('matched')}/{pi.get('n_a')}"
    N[f'ariadiff12_{s}'] = f"{fmt_int(ad.get('edits') or 0)}/{fmt_int((ad.get('lines_a') or 0) + (ad.get('lines_b') or 0))}"

# run3 status by group
rows = []
for g in GROUPS + ['ALL']:
    sids = GS[g]
    c = Counter(SMD[s]['run3_status'] for s in sids)
    rows.append([GROUP_LABEL[g], len(sids)] + [c.get(k, 0) for k in ('ok', 'not_spa', 'no_nav_link', 'nav_click_failed')])
write_table('t4_run3_status', ['分组', '站点', 'ok（进入 r1↔r3）', 'not_spa（整页刷新）', 'no_nav_link', 'nav_click_failed'], rows)

# attribute families (extract.mjs)
FAM_ZH = {
    'id:auto': 'id（自动生成）', 'id:semantic': 'id（语义）', 'class:hash': 'class 哈希/生成类', 'class:library': 'class 组件库前缀类',
    'class:atomic': 'class 原子类', 'class:semantic': 'class 语义类', 'aria-label': 'aria-label', 'aria-idref': 'aria 引用 id（controls/labelledby/describedby/owns/activedescendant…）',
    'aria-state': 'aria 状态（expanded/selected/pressed/current/hidden…）', 'aria-other': 'aria 其他（haspopup/orientation…）', 'role': 'role 属性',
    'data-testid': 'data-testid/test/cy/qa', 'data-testid-ext': 'data-(test|qa|cy|e2e|automation)* 扩展', 'data-v': 'data-v-*（Vue scoped）',
    'data-state-like': 'data-* 状态类（data-state/active/open…）', 'data-other': 'data-* 其他', 'href': 'href（注：对齐键的一部分）',
    'for(idref)': 'for（引用 id）', 'title': 'title', 'name': 'name 属性', 'placeholder': 'placeholder', 'alt': 'alt', 'type': 'type',
    'other-attr': '其他属性（tabindex/target/rel/src…）', 'ax-name': '可访问名称（CDP AX）', 'ax-role': 'AX role',
}
FAM_ORDER = list(FAM_ZH)
AC = rcsv(os.path.join(EXT, 'attr_changes.csv'))


def fam_agg(cmp, scope, sids=None):
    agg = defaultdict(lambda: {'pairs': 0, 'changed': 0, 'au': 0, 'ac': 0, 'sites': set(), 'csites': set()})
    for r in AC:
        if r['cmp'] != cmp or r['scope'] != scope or (sids is not None and r['site_id'] not in sids):
            continue
        a = agg[r['family']]
        a['pairs'] += int(r['pairs'])
        a['changed'] += int(r['changed'])
        a['au'] += int(r['attr_union'])
        a['ac'] += int(r['attr_changed'])
        a['sites'].add(r['site_id'])
        if int(r['changed']):
            a['csites'].add(r['site_id'])
    return agg


for scope in ('pgi', 'sk'):
    rows = []
    a12, a13 = fam_agg('r1_r2', scope), fam_agg('r1_r3', scope)
    a12a = fam_agg('r1_r2', scope, set(GS['ADMIN']))
    for f in FAM_ORDER:
        if f not in a12 and f not in a13:
            continue
        cells = [FAM_ZH[f]]
        for a in (a12, a13, a12a):
            x = a.get(f)
            if not x or not x['pairs']:
                cells.append('–')
                continue
            cells.append(f"{pct(x['changed'] / x['pairs'], 2)}（{fmt_int(x['changed'])}/{fmt_int(x['pairs'])}）；站 {len(x['csites'])}/{len(x['sites'])}")
        rows.append(cells)
        for tag, a in (('st12', a12), ('st13', a13), ('st12A', a12a)):
            x = a.get(f)
            if x and x['pairs']:
                k = f"fam_{tag}_{scope}_{f.replace(':', '_').replace('-', '_').replace('(', '_').replace(')', '')}"
                N[k + '_rate'] = pct(x['changed'] / x['pairs'], 2)
                N[k + '_frac'] = f"{fmt_int(x['changed'])}/{fmt_int(x['pairs'])}"
                N[k + '_sites'] = f"{len(x['csites'])}/{len(x['sites'])}"
    write_table(f't4_attr_families_{scope}', ['属性族（' + SET_ZH[scope] + '）', 'run1↔run2 刷新：变化率（变化/配对）；有变化站/有该属性站',
                                              f"run1↔run3 SPA 往返（{N['n_run3_ok']} 站）", 'run1↔run2，仅 ADMIN'], rows,
                note='配对 = 按 tag+文本前 60 字+href 对齐上、且至少一边带该属性族的元素；变化 = 该族任一属性的值不同或只在一边出现。来源：results/report_tables/_extract/attr_changes.csv。')

IR = rcsv(os.path.join(EXT, 'id_changes_by_rule.csv'))
for scope in ('pgi', 'sk'):
    agg = defaultdict(lambda: {'p12': 0, 'c12': 0, 's12': set(), 'cs12': set(), 'p13': 0, 'c13': 0, 's13': set(), 'cs13': set(), 'cat': ''})
    for r in IR:
        if r['scope'] != scope:
            continue
        a = agg[r['id_rule']]
        a['cat'] = r['id_cat']
        t = '12' if r['cmp'] == 'r1_r2' else '13'
        a['p' + t] += int(r['pairs'])
        a['c' + t] += int(r['changed'])
        a['s' + t].add(r['site_id'])
        if int(r['changed']):
            a['cs' + t].add(r['site_id'])
    rows = []
    for k, a in sorted(agg.items(), key=lambda kv: (kv[1]['cat'], -kv[1]['p12'])):
        kk = re.sub(r'[^A-Za-z0-9]+', '_', k).strip('_')
        if a['p12']:
            N[f'idr12_{scope}_{kk}'] = f"{fmt_int(a['c12'])}/{fmt_int(a['p12'])}"
            N[f'idr12_{scope}_{kk}_sites'] = len(a['s12'])
        rows.append([k, a['cat'], f"{fmt_int(a['c12'])}/{fmt_int(a['p12'])}" if a['p12'] else '–', f"{len(a['cs12'])}/{len(a['s12'])}" if a['p12'] else '–',
                     f"{fmt_int(a['c13'])}/{fmt_int(a['p13'])}" if a['p13'] else '–', f"{len(a['cs13'])}/{len(a['s13'])}" if a['p13'] else '–'])
    write_table(f't4_id_rules_{scope}', ['id 子规则', '类别', '刷新：变化/配对', '刷新：有变化站/有该类 id 站', 'SPA 往返：变化/配对', 'SPA 往返：有变化站/站'], rows)

# how ids changed (extract.mjs idTransition): React useId server(R)->client(r) switch, random prefix, counter shift, other
TR = rcsv(os.path.join(EXT, 'id_transitions.csv'))
TR_ZH = {'react-useid-ssr-to-client': 'React useId 服务端格式（R）→ 客户端格式（r）', 'react-useid-client-to-ssr': 'React useId 客户端格式 → 服务端格式',
         'random-prefix-useid-unchanged': '随机前缀变、useId 部分不变（如 react-aria<随机数>-）', 'react-useid-counter-shift': 'React useId 序号平移',
         'appear-or-disappear': '只在一边有 id', 'other': '其他（随机串 / 计数器 / uuid 等）', 'contains-react-useid': '含 React useId 的 class token'}
rows = []
for scope in ('pgi', 'sk'):  # table = pgi only; numbers for both (sk keys are prefixed trsk_)
    agg = defaultdict(lambda: {'n': 0, 's': set()})
    for r in TR:
        if r['scope'] != scope:
            continue
        a = agg[(r['cmp'], r['what'], r['kind'])]
        a['n'] += int(r['changed'])
        a['s'].add(r['site_id'])
    for (cmp, what, kind), a in sorted(agg.items(), key=lambda kv: (kv[0][0], kv[0][1], -kv[1]['n'])):
        if scope == 'pgi':
            rows.append(['刷新 r1↔r2' if cmp == 'r1_r2' else 'SPA 往返 r1↔r3', what, TR_ZH.get(kind, kind), fmt_int(a['n']), len(a['s']), '、'.join(sorted(a['s']))])
        kp = ('tr' if scope == 'pgi' else 'trsk') + f"_{cmp}_{what.replace(':', '_').replace('-', '_')}_{kind.replace('-', '_')}"
        N[kp] = fmt_int(a['n'])
        N[kp + '_sites'] = len(a['s'])
write_table('t4_id_transitions', ['比较', '对象', '变化方式', '变化数', '站点数', '站点'], rows,
            note='只统计全页可见交互元素中已对齐、且值变化的 id（及 SPA 往返中变化的、内含 React useId 的 class token）。React useId 服务端渲染/水合时用大写 R（如 `_R_lblinpf7apflb_`），纯客户端渲染用小写 r（如 `_r_8_`），格式规则见 scripts/measure/README.md R5。来源：_extract/id_transitions.csv。')

EX = rcsv(os.path.join(EXT, 'change_examples.csv'))
SCOPE_ZH = {'pgi': '全页交互元素', 'ski': '骨架内交互元素', 'sk': '骨架内全部元素'}
rows = []
seen = set()
for scope in ('pgi', 'ski', 'sk'):  # prefer an example from the page-interactive scope
    for r in EX:
        if r['cmp'] != 'r1_r2' or r['scope'] != scope or r['family'] not in ('id:auto', 'id:semantic', 'aria-idref', 'data-other', 'class:hash', 'class:library', 'ax-name', 'aria-state'):
            continue
        k = (r['site_id'], r['family'])
        if k in seen:
            continue
        seen.add(k)
        rows.append([r['site_id'], SCOPE_ZH[scope], FAM_ZH.get(r['family'], r['family']), r['attr'], r['run1'], r['other']])
rows.sort(key=lambda x: (x[0], x[2]))
write_table('t4_refresh_examples', ['site_id', '范围', '属性族', '属性', 'run1', 'run2'], rows, note='刷新（run1↔run2）中值发生变化的例子：每站每个属性族只列 1 个，优先取全页交互元素中的；值截断到 60 字符。来源：_extract/change_examples.csv。')

# ---------------------------------------------------------------------------
# 6. interactive elements: locatability
# ---------------------------------------------------------------------------
LOC = rcsv(os.path.join(EXT, 'locators_run1.csv'))
LOCD = defaultdict(dict)
for r in LOC:
    LOCD[r['scope']][r['site_id']] = {k: (int(v) if k not in ('site_id', 'group', 'scope') else v) for k, v in r.items()}
LOC_METRICS = [  # label, numerator, denominator
    ('其中标准交互元素（a[href]、button、input… 等选择器命中）', 'standard', 'visible'),
    ('其中假按钮（div/span + cursor:pointer，非标准交互）', 'fake', 'visible'),
    ('有可访问名称', 'named', 'ax_known'),
    ('  名称含私有区字符（图标字体）', 'named_pua', 'named'),
    ('role+name 在页面内唯一', 'role_name_unique', 'visible'),
    ('有 data-testid/test/cy/qa', 'testid_any', 'visible'),
    ('  且唯一', 'testid_unique', 'visible'),
    ('有扩展测试属性 data-(test|qa|cy|e2e|automation)*', 'testid_ext_any', 'visible'),
    ('有非自动 id（启发式判断，1.4）', 'id_semantic_any', 'visible'),
    ('  且唯一', 'id_semantic_unique', 'visible'),
    ('有自动 id', 'id_auto_any', 'visible'),
    ('有 id（任意）', 'with_id', 'visible'),
    ('有非哈希 class', 'class_nonhash_any', 'visible'),
    ('  非哈希 class 组合唯一', 'class_nonhash_unique', 'visible'),
    ('有组件库前缀类', 'class_library_any', 'visible'),
    ('  组件库前缀类组合唯一', 'class_library_unique', 'visible'),
    ('文字在交互元素中唯一', 'text_unique', 'visible'),
    ('链接有 href', 'links_href', 'links'),
    ('链接 href 唯一（a[href=…]）', 'href_unique', 'href_any'),
    ('至少有一种语义级唯一定位（role+name / testid / 非自动 id）', 'semantic_unique_any', 'visible'),
    ('没有 role+name / testid / 非自动 id 唯一定位', 'no_unique_semantic_but_class_or_path', 'visible'),
    ('  其中文字或 href 唯一', 'no_semantic_but_text_or_href', 'visible'),
    ('  其中只能靠 class 组合或结构路径', 'only_class_or_path', 'visible'),
    ('无名 button/link（AX role=button/link 且名称为空）', 'btnlink_nameless', 'btnlink'),
    ('无名交互元素（全部角色）', None, 'ax_known'),
    ('假按钮且 AX 角色为 generic/none（对读屏与 getByRole 不可见）', 'fake_generic', 'visible'),
    ('对照：只算标准交互元素（分母去掉假按钮）——有可访问名称', 'std_named', 'std_ax_known'),
    ('  ——role+name 在页面内唯一', 'std_role_name_unique', 'standard'),
    ('  ——没有 role+name / testid / 非自动 id 唯一定位', 'std_no_unique_semantic', 'standard'),
    ('  ——其中只能靠 class 组合或结构路径', 'std_only_class_or_path', 'standard'),
]


def loc_agg(scope, sids, num, den):
    vals, nn, dd, pos, n = [], 0, 0, 0, 0
    for s in sids:
        r = LOCD[scope].get(s)
        if not r or not r[den]:
            continue
        x = (r['ax_known'] - r['named']) if num is None else r[num]
        n += 1
        vals.append(x / r[den])
        nn += x
        dd += r[den]
        if x >= 1:
            pos += 1
    return {'n': n, 'median': med(vals), 'pooled': nn / dd if dd else None, 'num': nn, 'den': dd, 'pos': pos}


for scope, scope_zh in (('pg', '全页'), ('sk', '骨架内')):
    cols = [('全部', GS['ALL']), ('A+B+C', GS['A+B+C']), ('A', GS['A']), ('B', GS['B']), ('C', GS['C']), ('ADMIN 后台', GS['ADMIN'])]
    hdr = [f'可见交互元素（{scope_zh}）'] + [f'{l}：中位数 / 合计 / 至少 1 个的站' for l, _ in cols]
    rows = []
    for label, num, den in LOC_METRICS:
        row = [label]
        for gl, sids in cols:
            a = loc_agg(scope, sids, num, den)
            row.append('–' if not a['n'] else f"{pct(a['median'])} / {pct(a['pooled'])}（{fmt_int(a['num'])}/{fmt_int(a['den'])}） / {a['pos']}/{a['n']}")
            key = f"loc_{scope}_{num or 'nameless_all'}_{GKEY.get(gl, gl.split()[0])}"
            N[key + '_med'] = pct(a['median'])
            N[key + '_pool'] = pct(a['pooled'])
            N[key + '_frac'] = f"{fmt_int(a['num'])}/{fmt_int(a['den'])}"
            N[key + '_pos'] = f"{a['pos']}/{a['n']}"
        rows.append(row)
    write_table(f't6_locatability_{scope}', hdr, rows,
                note='可见交互元素 = 标准交互元素（1.4 的选择器命中且可见）+ 假按钮，两者都计入分母。分母：「有可访问名称」「无名交互元素」= 有 CDP AX 结果的可见交互元素；「名称含私有区字符」= 有名称的元素；「无名 button/link」= AX role 为 button/link 的元素；「链接有 href」= 链接（a 元素或 role=link）；「href 唯一」= 带 href 的元素；其余 = 可见交互元素。唯一 = 用该定位方式在同一页面（run1）只命中这 1 个元素。组件库前缀类组合 = 只取元素上的组件库 / 第三方前缀类 token。')

# accessible-name sources (CDP AX `src` of the computed name), pooled counts; denominator = elements that have a name
NAMESRC = ['contents', 'aria-label', 'aria-labelledby', 'label', 'placeholder', 'title', 'alt', 'value/implicit', 'other']
NAMESRC_ZH = {'contents': '元素内容（文字、子元素、伪元素）', 'aria-label': 'aria-label', 'aria-labelledby': 'aria-labelledby', 'label': '<label> 关联',
              'placeholder': 'placeholder', 'title': 'title', 'alt': 'alt（img 的 alt 作为元素自身名称来源）', 'value/implicit': 'value / 隐式', 'other': '其他'}
for scope, scope_zh in (('pg', '全页'), ('sk', '骨架内')):
    cols = [('全部', GS['ALL']), ('A+B+C', GS['A+B+C']), ('ADMIN 后台', GS['ADMIN'])]
    rows = []
    for k in NAMESRC:
        row = [NAMESRC_ZH[k]]
        for gl, sids in cols:
            a = loc_agg(scope, sids, 'namesrc_' + k, 'named')
            row.append(f"{fmt_int(a['num'])}/{fmt_int(a['den'])}（{pct(a['pooled'])}）；{a['pos']}/{a['n']} 站")
            key = f"namesrc_{scope}_{re.sub(r'[^a-z]+', '_', k)}_{GKEY.get(gl, gl.split()[0])}"
            N[key + '_frac'] = f"{fmt_int(a['num'])}/{fmt_int(a['den'])}"
            N[key + '_pool'] = pct(a['pooled'])
        rows.append(row)
    write_table(f't6_namesrc_{scope}', [f'可访问名称来源（{scope_zh}可见交互元素）'] + [f'{l}：个数/有名称的元素（合计占比）；有这种来源的站' for l, _ in cols], rows,
                note='名称来源取 CDP Accessibility.getFullAXTree 给出的计算名称来源（scripts/measure/lib/metrics.mjs 的 namesrc_*，与 site_metrics.csv 的 pg_it_namesrc_* 同一口径）；分母 = 有非空名称的可见交互元素。「元素内容」包括文字、子元素（含 img alt）和 CSS 伪元素文字，所以这类名称随文案变化。')
vis_tot = sum(LOCD['pg'][s]['visible'] for s in LOCD['pg'])
N['n_visible_inter_total'] = fmt_int(vis_tot)
N['n_visible_inter_admin'] = fmt_int(sum(LOCD['pg'][s]['visible'] for s in GS['ADMIN'] if s in LOCD['pg']))
N['n_sk_visible_inter_total'] = fmt_int(sum(LOCD['sk'][s]['visible'] for s in LOCD['sk']))
_ac = rcsv(os.path.join(EXT, 'align_check.csv'))
N['n_align_check_rows'] = len(_ac)
N['n_align_check_ok'] = sum(1 for r in _ac if r['ok'] == '1')
N['n_visible_standard_total'] = fmt_int(sum(LOCD['pg'][s]['standard'] for s in LOCD['pg']))
N['n_visible_fake_total'] = fmt_int(sum(LOCD['pg'][s]['fake'] for s in LOCD['pg']))
N['n_fake_generic_total'] = fmt_int(sum(LOCD['pg'][s]['fake_generic'] for s in LOCD['pg']))
assert sum(LOCD['pg'][s]['standard'] + LOCD['pg'][s]['fake'] for s in LOCD['pg']) == vis_tot
# skeleton share of visible interactive elements (site_metrics.csv: sk_it_visible / pg_it_visible); >=0.8 may mean the
# skeleton detector swallowed content areas (logs/measure-qa.md)
skr = []
for sid, m in SMD.items():
    a, b = fnum(m.get('sk_it_visible')), fnum(m.get('pg_it_visible'))
    if a is not None and b:
        skr.append((a / b, sid))
hi = sorted([t for t in skr if t[0] >= 0.8], key=lambda t: (-t[0], t[1]))
N['n_skel_share_ge80'] = len(hi)
N['skel_share_ge80_sites'] = '、'.join(f'{sid} {v:.2f}' for v, sid in hi)
# raw files kept out of git because they contain third-party credential-like strings (raw/.gitignore, written by scripts/git_guard.sh)
gi = [l.strip() for l in open(P('raw', '.gitignore'), encoding='utf-8') if l.strip().startswith('/')]
gsites = Counter(l.split('/')[1] for l in gi)
N['n_gitignored_files'] = len(gi)
N['n_gitignored_sites'] = len(gsites)
N['gitignored_sites'] = '、'.join(f'{sid}（{", ".join(sorted(set(os.path.basename(l) for l in gi if l.split("/")[1] == sid)))}，{k} 个文件）' for sid, k in sorted(gsites.items()))

# ADMIN per-site
rows = []
for s in GS['ADMIN']:
    r = LOCD['pg'][s]
    rk = LOCD['sk'].get(s, {})
    f = lambda a, b: f'{a}/{b}' if b else '–'
    rows.append([s, SMD[s]['tech_detected'], r['visible'], f(r['named'], r['ax_known']), f(r['role_name_unique'], r['visible']), f(r['testid_any'], r['visible']),
                 f(r['id_semantic_any'], r['visible']), f(r['id_auto_any'], r['visible']), f(r['btnlink_nameless'], r['btnlink']), f(r['fake'], r['visible']),
                 f(rk.get('role_name_unique', 0), rk.get('visible', 0)), SMD[s]['sk_rules']])
# fake buttons in ADMIN: the two sites with most fake buttons vs the other eight
adm_fake = sorted(GS['ADMIN'], key=lambda s: -LOCD['pg'][s]['fake'])
top2, rest = adm_fake[:2], adm_fake[2:]
N['admin_fake_top2'] = '、'.join(f"{s}（{LOCD['pg'][s]['fake']}/{LOCD['pg'][s]['visible']}）" for s in top2)
N['admin_fake_top2_frac'] = f"{sum(LOCD['pg'][s]['fake'] for s in top2)}/{sum(LOCD['pg'][s]['fake'] for s in GS['ADMIN'])}"
_rf, _rv = sum(LOCD['pg'][s]['fake'] for s in rest), sum(LOCD['pg'][s]['visible'] for s in rest)
N['admin_fake_rest_frac'] = f'{_rf}/{_rv}'
N['admin_fake_rest_pool'] = pct(_rf / _rv if _rv else None)
N['admin_fake_rest_n'] = len(rest)
# named elements with private-use glyphs, per ADMIN site
for s in GS['ADMIN']:
    N[f"pua_pg_{s}"] = f"{LOCD['pg'][s]['named_pua']}/{LOCD['pg'][s]['named']}"
write_table('t6_admin_sites', ['site_id', '运行时检测', '可见交互', '有名称', 'role+name 唯一', 'testid', '非自动 id', '自动 id', '无名 button/link', '假按钮', '骨架内 role+name 唯一', '骨架规则'], rows)

# ---------------------------------------------------------------------------
# 7. locator survival on live sites (extract.mjs)
# ---------------------------------------------------------------------------
SV = rcsv(os.path.join(EXT, 'locator_survival.csv'))
STRAT_ZH = {'role_name': 'role+name（getByRole 近似）', 'testid': 'data-testid 等', 'id_semantic': '非自动 id（#id）', 'id_auto': '自动 id（#id）',
            'class_nonhash': '非哈希 class 组合（.a.b，去掉哈希 token）', 'class_library': '组件库前缀类组合（只取组件库 / 第三方前缀 token）',
            'class_all': '全部 class 组合（元素的全部 token）', 'class_all_hash': '  其中元素带哈希 token', 'class_all_nohash': '  其中元素不带哈希 token',
            'text': '文字（交互元素内精确匹配；对齐键的一部分）', 'href': 'a[href=…]（对齐键的一部分）', 'path': '结构路径（近似 XPath）'}


def sv_agg(cmp, scope, sids):
    agg = defaultdict(lambda: Counter())
    sites = defaultdict(lambda: [set(), set()])
    for r in SV:
        if r['cmp'] != cmp or r['scope'] != scope or r['site_id'] not in sids:
            continue
        a = agg[r['strategy']]
        for k in ('run1_unique', 'unaligned', 'valid', 'same', 'missing', 'wrong', 'ambiguous'):
            a[k] += int(r[k])
        if int(r['valid']):
            sites[r['strategy']][0].add(r['site_id'])
            if int(r['valid']) != int(r['same']):
                sites[r['strategy']][1].add(r['site_id'])
    return agg, sites


for cmp, ctag in (('r1_r2', 'st12'), ('r1_r3', 'st13')):
    for scope in ('pgi', 'ski'):
        rows = []
        for gl, sids in (('全部', GS['ALL']), ('A+B+C', GS['A+B+C']), ('ADMIN', GS['ADMIN'])):
            agg, sites = sv_agg(cmp, scope, set(sids))
            for s in STRAT_ZH:
                a = agg.get(s)
                if not a or not a['valid']:
                    rows.append([gl, STRAT_ZH[s], a['run1_unique'] if a else 0, '–', '–', '–', '–', '–', '–', '–', '–'])
                    continue
                lb = a['same'] / a['run1_unique']
                rows.append([gl, STRAT_ZH[s], fmt_int(a['run1_unique']), fmt_int(a['valid']), f"{pct(a['same'] / a['valid'], 2)}（{fmt_int(a['same'])}/{fmt_int(a['valid'])}）",
                             a['missing'], a['wrong'], a['ambiguous'], f"{len(sites[s][1])}/{len(sites[s][0])}", fmt_int(a['unaligned']),
                             f"{pct(lb, 1)}（{fmt_int(a['same'])}/{fmt_int(a['run1_unique'])}）"])
                k = f"sv_{ctag}_{scope}_{s}_{GKEY[gl]}"
                N[k + '_rate'] = pct(a['same'] / a['valid'], 2)
                N[k + '_frac'] = f"{fmt_int(a['same'])}/{fmt_int(a['valid'])}"
                N[k + '_failsites'] = f"{len(sites[s][1])}/{len(sites[s][0])}"
                N[k + '_wrong'] = a['wrong']
                N[k + '_missing'] = a['missing']
                N[k + '_unaligned'] = fmt_int(a['unaligned'])
                N[k + '_run1u'] = fmt_int(a['run1_unique'])
                N[k + '_lb'] = pct(lb, 1)
                N[k + '_lbfrac'] = f"{fmt_int(a['same'])}/{fmt_int(a['run1_unique'])}"
        write_table(f't7_survival_{ctag}_{scope}', ['分组', '定位方式', 'run1 唯一', '可比较（已对齐）', '仍唯一命中同一元素（可比较口径）', '0 命中', '命中别的元素', '多命中', '有失败的站/可比较站',
                                                    '未对齐', '下界：未对齐也算失败（同一元素/run1 唯一）'], rows,
                    note='只评估 run1 上唯一命中的定位器。「可比较」= run1 元素在另一次 run 里按「标签 | 文字前 60 字 | href」对齐上了，即文字和 href 都没变的元素；文字或 href 变了的元素对不上，不进「可比较」的分母。所以「可比较口径」是条件存活率，偏高；「下界」把对不上的全部算作失败（其中有的元素其实只是文字变了、定位器仍可用，有的是元素消失），真实存活率在两者之间。文字与 href 本身是对齐键，可比较口径下必然 100%，只能看下界。')
        # per-site survival for sites with failures (used in the text)
        for r in SV:
            if r['cmp'] == cmp and r['scope'] == scope and r['strategy'] in ('role_name', 'path', 'class_all', 'class_all_hash', 'class_nonhash') and int(r['valid']) and int(r['valid']) != int(r['same']):
                N[f"svsite_{ctag}_{scope}_{r['strategy']}_{r['site_id']}"] = f"{r['same']}/{r['valid']}"
        for s in ('class_all', 'class_all_hash', 'class_nonhash', 'role_name'):
            fl = sorted([(int(r['valid']) - int(r['same']), r['site_id']) for r in SV
                         if r['cmp'] == cmp and r['scope'] == scope and r['strategy'] == s and int(r['valid']) != int(r['same'])], key=lambda t: (-t[0], t[1]))
            N[f"svfails_{ctag}_{scope}_{s}"] = '、'.join(f'{sid} {k}' for k, sid in fl) or '无'
        # per-site unaligned role+name locators in the ADMIN group
        for r in SV:
            if r['cmp'] == cmp and r['scope'] == scope and r['strategy'] == 'role_name' and r['site_id'] in GS['ADMIN']:
                N[f"svun_{ctag}_{scope}_role_name_{r['site_id']}"] = r['unaligned']

# ---------------------------------------------------------------------------
# 8. classifier audit (optional)
# ---------------------------------------------------------------------------
# every results/classifier_audit*.csv that carries a classifier category and an audit label is one audit round
# (round 1: results/classifier_audit.csv; later rounds are picked up by file name, e.g. classifier_audit_r2.csv)
audit_files = [f for f in sorted(glob.glob(P('results', 'classifier_audit*.csv'))) if not re.search(r'_(sample|blind|key)[^/]*\.csv$', f)]
audit_rows = []
audit_sets = {}
n_audit_rounds = 0
for f in audit_files:
    rr = rcsv(f)
    if not rr:
        continue
    keys = rr[0].keys()
    labcol = next((k for k in ('audit_label', 'human_label', 'label') if k in keys), None)
    catcol = next((k for k in ('classifier_category', 'category', 'auto_category') if k in keys), None)
    if not labcol or not catcol or not any(r[labcol] for r in rr):
        continue
    n_audit_rounds += 1
    rid = re.search(r'_(r\d+)\.csv$', f)
    rid = rid.group(1) if rid else f"r{n_audit_rounds}"
    by = defaultdict(Counter)
    for r in rr:
        by[r[catcol]][(r[labcol] or '').strip().lower()] += 1
    has_conf = 'audit_confidence' in keys

    def is_low(r):
        return has_conf and (r['audit_confidence'] or '').strip().lower() == 'low'

    tot_all = ok_all = 0
    for cat in CATS:
        c = by.get(cat, Counter())
        tot = sum(c.values())
        ok = c.get(cat, 0)
        tot_all += tot
        ok_all += ok
        hi = [r for r in rr if r[catcol] == cat and not is_low(r)]
        ok_hi = sum(1 for r in hi if (r[labcol] or '').strip().lower() == cat)
        audit_rows.append([rid, os.path.relpath(f, ROOT), cat, tot, ok, pct(ok / tot if tot else None),
                           f'{ok_hi}/{len(hi)}（{pct(ok_hi / len(hi) if hi else None)}）' if has_conf else '',
                           '；'.join(f'{k or "(空)"} {v}' for k, v in c.most_common())])
        N[f'audit_{rid}_{cat}_acc'] = pct(ok / tot if tot else None)
        N[f'audit_{rid}_{cat}_frac'] = f'{ok}/{tot}'
        if has_conf:
            N[f'audit_{rid}_{cat}_hi_frac'] = f'{ok_hi}/{len(hi)}'
            N[f'audit_{rid}_{cat}_hi_acc'] = pct(ok_hi / len(hi) if hi else None)
    hi = [r for r in rr if not is_low(r)]
    ok_hi = sum(1 for r in hi if (r[labcol] or '').strip().lower() == r[catcol])
    audit_rows.append([rid, os.path.relpath(f, ROOT), '合计', tot_all, ok_all, pct(ok_all / tot_all if tot_all else None),
                       f'{ok_hi}/{len(hi)}（{pct(ok_hi / len(hi) if hi else None)}）' if has_conf else '', ''])
    sitecol = 'site_id' if 'site_id' in keys else None
    if sitecol:
        N[f'audit_{rid}_n_sites'] = len({r[sitecol] for r in rr})
        audit_sets[rid] = ({r['token'] for r in rr}, {(r[sitecol], r['token']) for r in rr})
    N[f'audit_{rid}_n_low'] = sum(1 for r in rr if is_low(r))
    N[f'audit_{rid}_all_acc'] = pct(ok_all / tot_all if tot_all else None)
    N[f'audit_{rid}_all_frac'] = f'{ok_all}/{tot_all}'
    if has_conf:  # excluding the auditor's low-confidence labels
        N[f'audit_{rid}_hi_frac'] = f'{ok_hi}/{len(hi)}'
        N[f'audit_{rid}_hi_acc'] = pct(ok_hi / len(hi) if hi else None)
N['audit_rounds'] = n_audit_rounds
if 'r1' in audit_sets and 'r2' in audit_sets:  # the round-2 sample must not reuse round-1 tokens
    N['audit_r1_r2_token_overlap'] = len(audit_sets['r1'][0] & audit_sets['r2'][0])
    N['audit_r1_r2_pair_overlap'] = len(audit_sets['r1'][1] & audit_sets['r2'][1])
if audit_rows:
    write_table('t8_classifier_audit', ['轮次', '文件', '分类器类别', '核查样本', '核查标签与分类器一致', '一致率（≈该类精确率）', '排除核查员 low 置信度后', '核查标签分布'], audit_rows,
                note='按分类器类别分层抽样（每类 50 个 (站点, token)），所以一致率是该类的精确率，不是召回率；样本按不同的 (站点, token) 抽，没有按出现次数加权。核查员是独立的 AI agent，不是人类。')
else:
    write_table('t8_classifier_audit', ['状态'], [['分类器核查尚未完成（results/ 下没有带标注的 classifier_audit*.csv）']])

# ---------------------------------------------------------------------------
with open(os.path.join(OUT, 'numbers.json'), 'w', encoding='utf-8') as f:
    json.dump(N, f, ensure_ascii=False, indent=1, sort_keys=True)
with open(os.path.join(OUT, 'tables.json'), 'w', encoding='utf-8') as f:
    json.dump(TABLES, f, ensure_ascii=False, indent=1)
print(f'tables: {len(TABLES)}; numbers: {len(N)}; out: {os.path.relpath(OUT, ROOT)}')
