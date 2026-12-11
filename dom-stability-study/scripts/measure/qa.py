#!/usr/bin/env python3
"""Sanity checks for the measurement run. Prints markdown sections to stdout.
usage: python3 -I scripts/measure/qa.py <project_root> [spot_site ...]  (markdown to stdout; used for logs/measure-qa.md)"""
import csv, gzip, json, os, random, re, struct, sys
from collections import Counter
from html.parser import HTMLParser

ROOT = sys.argv[1]
RAW = os.environ.get('QA_RAW') or os.path.join(ROOT, 'raw')
csv.field_size_limit(10**8)

def rj(p, d=None):
    try:
        with open(p) as f: return json.load(f)
    except Exception: return d

sites = list(csv.DictReader(open(os.environ.get('QA_SITES') or os.path.join(ROOT, 'data/sites.csv'))))
metrics = {r['site_id']: r for r in csv.DictReader(open(os.environ.get('QA_METRICS') or os.path.join(ROOT, 'results/site_metrics.csv')))}

# ---------- 1. status distribution ----------
st = {}
for s in sites:
    st[s['site_id']] = rj(os.path.join(RAW, s['site_id'], 'status.json'), None)
print('## 1. status 分布\n')
cnt = Counter((v or {}).get('status', 'missing') for v in st.values())
print('| status | 站点数 |\n|---|---|')
for k, v in sorted(cnt.items()): print(f'| {k} | {v} |')
print(f'| 合计 | {sum(cnt.values())} |\n')
for sid, v in st.items():
    if not v or v.get('status') != 'ok':
        print(f'- {sid}: status={v and v.get("status")} reason={v and v.get("reason")} run3={v and v.get("run3_status")}')
r3 = Counter((v or {}).get('run3_status', '') for v in st.values() if v)
print('\nrun3_status 分布: ' + ', '.join(f'{k or "(空)"}={n}' for k, n in sorted(r3.items())) + '\n')

# ---------- 2. completeness ----------
FILES = ['page.html', 'aria.yml', 'aria_ai.yml', 'screenshot.jpg', 'dom.json.gz', 'evidence.json', 'ax.json.gz', 'meta.json']
print('## 2. 三次 run 是否齐全\n')
print('口径：run1、run2 必须 ok 且 8 个文件齐全；run3 只有 run3_status=ok 时才采集文件（其余状态按设计只记 meta.json），所以 run3 只检查 ok 的那部分。\n')
bad12, bad3, ok3 = [], [], 0
for sid, v in st.items():
    if not v: continue
    for rn in ('run1', 'run2'):
        ok = ((v.get('runs') or {}).get(rn) or {}).get('ok')
        lack = [f for f in FILES if not os.path.exists(os.path.join(RAW, sid, rn, f))]
        if not ok or lack: bad12.append(f'{sid} {rn}(ok={ok}, 缺 {",".join(lack) or "-"})')
    if v.get('run3_status') == 'ok':
        lack = [f for f in FILES if not os.path.exists(os.path.join(RAW, sid, 'run3', f))]
        if lack: bad3.append(f'{sid} run3 缺 {",".join(lack)}')
        else: ok3 += 1
print(f'run1+run2 齐全: {sum(1 for v in st.values() if v) - len(set(x.split()[0] for x in bad12))} / {sum(1 for v in st.values() if v)} 站；run3_status=ok 且文件齐全: {ok3} 站；run3_status=ok 但缺文件: {len(bad3)}\n')
for x in bad12 + bad3: print('- ' + x)
nn = [(sid, m) for sid, m in metrics.items() if m.get('run3_status') == 'no_nav_link']
nn_nosk = [sid for sid, m in nn if m.get('sk_rules') == 'none']
print(f'\nno_nav_link {len(nn)} 站中，没识别出骨架（因而没有候选区域）的 {len(nn_nosk)} 站：{", ".join(nn_nosk) or "-"}；其余 {len(nn) - len(nn_nosk)} 站有骨架但骨架里没有合格的同源导航链接（只有锚点/外链/当前页/登录类链接）。\n')
ncf = [sid for sid, m in metrics.items() if m.get('run3_status') == 'nav_click_failed']
print(f'nav_click_failed: {", ".join(ncf) or "-"}（3 个候选链接点击均超时，多为遮罩/折叠菜单挡住，按规则不去点同意按钮）\n')

# ---------- 3. expected vs detected ----------
MAP = {
    'react': [['react']], 'next': [['nextjs']], 'preact': [['preact']], 'vue': [['vue3', 'vue2']], 'jquery': [['jquery']],
    '@tanstack/react-start': [['tanstack-router']], 'solid-js': [['solid']], 'astro': [['astro']], 'svelte': [['svelte', 'sveltekit']],
    'lit': [['lit']], '@angular/core': [['angular']], 'tailwindcss': [['tailwind']], 'styled-jsx': [['styled-jsx']],
    'sass': None, 'less': None, 'stylus': None,
    '@emotion/react': [['emotion']], 'goober': [['goober']], 'styled-components': [['styled-components']], 'bootstrap': [['bootstrap']],
    '@vanilla-extract/css': [['vanilla-extract']], 'jss': [['jss']],
    '@radix-ui/react-dialog': [['radix-primitives']], '@base-ui/react': [['base-ui']], '@mui/material': [['mui']],
    '@headlessui/react': [['headlessui']], '@headlessui/vue': [['headlessui']], 'react-aria-components': [['react-aria']],
    '@kobalte/core': [['kobalte']], 'antd': [['antd']], '@mantine/core': [['mantine']], 'reka-ui': [['reka-ui']],
    '@angular/material': [['angular-material']],
    'vue2+element-ui': [['vue2'], ['element-ui']],
    'bootstrap5+vanilla-js(AdminLTE4)': [['bootstrap']], 'bootstrap5+vanilla-js': [['bootstrap']],
    'react+antd(umi/max)': [['react'], ['antd']], 'react+antd (framework, Finefoods example)': [['react'], ['antd']],
    'php+laravel+livewire+alpine+tailwind (framework)': [['livewire'], ['alpine'], ['tailwind']],
    'react+mui (framework)': [['react'], ['mui']], 'angular15+nebular': [['angular'], ['nebular']],
    'vanilla-js+scss+vite (2026 redesign v4)': 'NOFW',
}
print('## 3. 运行时检测 vs expected_tech\n')
print('判定：expected_tech 映射成检测器的技术 id（见下方脚本映射），只看主检测结果 tech_detected；只在 tech_minor（覆盖率<5%）出现记为“仅次要”。Sass/Less/Stylus 运行时不可检测，不参与判定。\n')
mism, undet, match, nodata = [], [], 0, []
for s in sites:
    sid = s['site_id']; m = metrics.get(sid)
    exps = (m and m.get('expected_tech_all') or s['expected_tech']).split(';')
    if not m or m.get('tech_detected') is None or (m.get('status') not in ('ok', 'partial', 'timeout')):
        nodata.append(sid); continue
    det = set(filter(None, m['tech_detected'].split(';')))
    minor = set(x.split('(')[0] for x in filter(None, m.get('tech_minor', '').split(';')))
    fw = m.get('tech_framework', '')
    for e in exps:
        req = MAP.get(e, 'UNMAPPED')
        if req is None: undet.append((sid, e, m['tech_detected'])); continue
        if req == 'UNMAPPED': mism.append((sid, e, m['tech_detected'], '映射缺失')); continue
        if req == 'NOFW':
            if fw: mism.append((sid, e, m['tech_detected'], f'检测到框架 {fw}'))
            else: match += 1
            continue
        missing = [alts for alts in req if not (set(alts) & det)]
        if not missing: match += 1
        else:
            note = '缺 ' + ' & '.join('/'.join(a) for a in missing)
            if all(set(a) & minor for a in missing): note += '（仅次要）'
            mism.append((sid, e, m['tech_detected'], note))
print(f'一致 {match} 项；不一致 {len(mism)} 项；不可检测（Sass/Less/Stylus）{len(undet)} 项；无检测数据 {len(nodata)} 站（{", ".join(nodata) or "-"}）\n')
print('| site_id | role | url | expected_tech | tech_detected | 说明 |\n|---|---|---|---|---|---|')
for sid, e, d, n in mism: print(f'| {sid} | {metrics[sid].get("role")} | {metrics[sid].get("url")} | {e} | {d or "(无)"} | {n} |')
print()

# ---------- 4. skeleton ----------
print('## 4. 骨架识别\n')
none = [(sid, m) for sid, m in metrics.items() if m.get('sk_rules') == 'none']
fb = [(sid, m) for sid, m in metrics.items() if m.get('sk_rules', '').startswith('fallback')]
withsk = [sid for sid, m in metrics.items() if m.get('sk_rules') not in (None, '', 'none')]
print(f'有骨架 {len(withsk)} 站（其中 fallback 规则 {len(fb)} 站）；未识别出骨架 {len(none)} 站：\n')
for sid, m in none: print(f'- {sid} ({m.get("group")}, {m.get("tech_detected")}) elements={m.get("elements")} pg_it_visible={m.get("pg_it_visible")}')
print()
big = [(sid, m['sk_inter_share']) for sid, m in metrics.items() if m.get('sk_inter_share') not in (None, '') and float(m['sk_inter_share']) >= 0.8]
print('骨架占交互元素 ≥0.8 的站点（可能把内容区算进骨架，需留意）: ' + (', '.join(f'{a}={float(b):.2f}' for a, b in big) or '无') + '\n')

small = sorted(((sid, int(m['elements'])) for sid, m in metrics.items() if m.get('elements') and int(m['elements']) < 100), key=lambda x: x[1])
print('元素数 <100 的页面（可能不具代表性，见第 6 节人工查看）: ' + ', '.join(f'{a}({b})' for a, b in small) + '\n')

# ---------- 5. spot checks ----------
class P(HTMLParser):
    VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr', 'param', 'keygen'}
    def __init__(s):
        super().__init__(convert_charrefs=True)
        s.stack = []; s.in_body = False; s.n = 0; s.ids = 0; s.cls = 0; s.ahref = 0; s.btn = 0; s.skip = 0
    def handle_starttag(s, tag, attrs):
        a = dict(attrs)
        if tag == 'body': s.in_body = True
        if not s.in_body: return
        if s.skip == 0 and tag not in NOCOUNT:
            s.n += 1
            if a.get('id'): s.ids += 1
            if a.get('class'): s.cls += len(a['class'].split())
            if tag == 'a' and a.get('href') is not None: s.ahref += 1
            if tag == 'button': s.btn += 1
        if tag in self_void: return
        s.stack.append(tag)
        if tag in ('svg', 'template', 'noscript', 'script', 'style') or s.skip: s.skip += 1
    def handle_startendtag(s, tag, attrs):
        s.handle_starttag(tag, attrs)
        if tag not in self_void and s.stack and s.stack[-1] == tag:
            s.stack.pop()
            if s.skip: s.skip -= 1
    def handle_endtag(s, tag):
        if tag in self_void or not s.in_body: return
        while s.stack:
            t = s.stack.pop()
            if s.skip: s.skip -= 1
            if t == tag: break
self_void = P.VOID
NOCOUNT = {'script', 'style', 'noscript', 'template', 'link', 'meta', 'title', 'base'}

def jpeg_size(p):
    with open(p, 'rb') as f: data = f.read()
    i = 2
    while i < len(data):
        if data[i] != 0xFF: i += 1; continue
        mk = data[i + 1]
        if mk in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack('>HH', data[i + 5:i + 9]); return w, h
        ln = struct.unpack('>H', data[i + 2:i + 4])[0]; i += 2 + ln
    return None

ok_sites = sorted(sid for sid, v in st.items() if v and v.get('status') == 'ok')
spot = sys.argv[2:] or random.Random(20261211).sample(ok_sites, 4)
print('## 5. 原始文件抽查（run1）\n')
print(f'抽样：{"指定" if sys.argv[2:] else "random.Random(20261211).sample(status=ok 站点, 4)"} → {", ".join(spot)}\n')
print('独立重算：用 Python html.parser 解析 page.html 的 body（与采集口径一致：不计 script/style/noscript/template/link/meta/title/base，跳过 svg 内部），与 dom.json.gz 的光 DOM 记录（sd=0）和 analysis.json 对比；aria_ai.yml 的 `[ref=` 数与 analysis 的 refs_a 对比；截图读 JPEG 头的宽高。\n')
for sid in spot:
    d = os.path.join(RAW, sid, 'run1')
    an = rj(os.path.join(RAW, sid, 'analysis.json'), {})
    m1 = (an.get('runs') or {}).get('run1') or {}
    dom = json.load(gzip.open(os.path.join(d, 'dom.json.gz')))
    recs = dom['recs']; light = [r for r in recs if not r.get('sd')]
    p = P(); p.feed(open(os.path.join(d, 'page.html'), encoding='utf-8', errors='replace').read())
    r_ids = sum(1 for r in recs if r.get('id')); r_cls = sum(len(r['c'].split()) for r in recs if r.get('c'))
    l_ids = sum(1 for r in light if r.get('id')); l_cls = sum(len(r['c'].split()) for r in light if r.get('c'))
    l_ahref = sum(1 for r in light if r['t'] == 'a' and r.get('h') is not None); l_btn = sum(1 for r in light if r['t'] == 'button')
    ai = open(os.path.join(d, 'aria_ai.yml'), encoding='utf-8').read()
    refs = len(re.findall(r'\[ref=[^\]]+\]', ai))
    ar = (((an.get('stability') or {}).get('r1_r2') or {}).get('ai_refs') or {})
    sz = jpeg_size(os.path.join(d, 'screenshot.jpg'))
    meta = rj(os.path.join(d, 'meta.json'), {})
    m = metrics.get(sid, {})
    print(f'### {sid}  ({m.get("url")})\n')
    print('| 项目 | 原始文件独立计数 | 采集/分析值 | 说明 |\n|---|---|---|---|')
    print(f'| body 元素数 | html {p.n} | dom 光 DOM {len(light)} / 含 shadow {len(recs)} / analysis.counts.elements {m1.get("counts", {}).get("elements")} | html 与 DOM 采集相隔约 1 s，且 html 不含 shadow DOM |')
    print(f'| 带 id 元素 | html {p.ids} | dom 光 DOM {l_ids} / 全部 {r_ids} / analysis.page.id.elements_with_id {m1.get("page", {}).get("id", {}).get("elements_with_id")} | |')
    print(f'| class token 实例 | html {p.cls} | dom 光 DOM {l_cls} / 全部 {r_cls} / analysis.page.cls.tokens_inst {m1.get("page", {}).get("cls", {}).get("tokens_inst")} | |')
    print(f'| a[href] / button | html {p.ahref} / {p.btn} | dom 光 DOM {l_ahref} / {l_btn} | |')
    print(f'| aria_ai `[ref=]` 数 | {refs} | analysis r1_r2.ai_refs.refs_a {ar.get("refs_a")} | |')
    print(f'| 截图 | {sz[0]}×{sz[1]} | mode={meta.get("screenshot_mode")} docH={dom.get("docH")} | fullpage 时高应≈docH |' if sz else '| 截图 | 读取失败 | | |')
    print(f'| 技术 | evidence: react_fiber={rj(os.path.join(d,"evidence.json"),{}).get("react_fiber_nodes")} vue3_app={rj(os.path.join(d,"evidence.json"),{}).get("vue3_app_roots")} | tech_detected={m.get("tech_detected")} | |')
    print(f'| 指标 | | pg_cls hash/lib/atomic/sem inst ratio = {m.get("pg_cls_hash_inst_ratio")}/{m.get("pg_cls_library_inst_ratio")}/{m.get("pg_cls_atomic_inst_ratio")}/{m.get("pg_cls_semantic_inst_ratio")}; named={m.get("pg_it_named_ratio")}; sk_rules={m.get("sk_rules")} | |')
    print()
