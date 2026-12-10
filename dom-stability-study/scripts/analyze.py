#!/usr/bin/env python3
"""Step 3 analysis: reads raw/<slug>/run{1,2,3}.json.gz (+ aria snapshots) written by measure.mjs and produces
results/site_metrics.csv, results/by_tech.csv, results/stability_by_category.csv, results/token_examples.csv,
results/audit/class_audit_sample.csv. Classification rules: scripts/classify.py.
"""
import csv, difflib, gzip, json, os, random, re, statistics, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classify import classify_class, classify_id, gen_rule

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else "raw")
RES = os.path.join(ROOT, "results")
SITES = os.path.join(ROOT, sys.argv[2] if len(sys.argv) > 2 else "data/sites.csv")
os.makedirs(os.path.join(RES, "audit"), exist_ok=True)

TESTID_STRICT = ("data-testid", "data-test", "data-test-id", "data-cy", "data-qa")
TESTID_BROAD_RX = re.compile(r"^data-(test|qa|cy|e2e|automation|tid|testing|selenium|pw)")
IDREF_ATTRS = ("aria-controls", "aria-labelledby", "aria-describedby", "aria-owns", "aria-activedescendant", "aria-details", "aria-errormessage", "aria-flowto")


def load(slug, run):
    p = os.path.join(RAW, slug, f"{run}.json.gz")
    if not os.path.exists(p):
        return None
    with gzip.open(p) as f:
        return json.load(f)


def read_text(slug, name):
    p = os.path.join(RAW, slug, name)
    return open(p, encoding="utf-8", errors="replace").read() if os.path.exists(p) else None


def pct(a, b):
    return round(100.0 * a / b, 2) if b else None


# ----------------------------------------------------------------------------------------------------------------
# technology detection (runtime evidence only)
# ----------------------------------------------------------------------------------------------------------------
def all_tokens(els):
    for e in els:
        for t in e.get("c", []) or []:
            yield t


def detect(run):
    sig = run["sig"]
    els = run["elements"]
    tok = collections.Counter(all_tokens(els))
    ids = [e.get("id") for e in els if e.get("id")]
    attrnames = collections.Counter(a for e in els for a in (e.get("a") or {}))
    tags = collections.Counter(e["tag"] for e in els)
    vp = sig.get("varPrefixes", {}) or {}
    sa = sig.get("styleAttrs", {}) or {}
    ev = {}
    fw, meta, css, ui = [], [], [], []

    def cnt(rx):
        r = re.compile(rx)
        return sum(v for k, v in tok.items() if r.search(k))

    def var(prefix):
        # measure.mjs keys custom properties by their first name segment ("--bs-blue" -> "--bs"), so compare on that
        key = "--" + prefix.strip("-").split("-")[0]
        return sum(v for k, v in vp.items() if k == key)

    # frameworks
    r = sig["react"]
    if r["fiber"] or r["legacy"] or r["container"]:
        vers = sorted({x.get("version") for x in r.get("versions", []) if x.get("pkg") in (None, "react-dom") and x.get("version")})
        fw.append("React"); ev["React"] = f"__reactFiber$ on {r['fiber']} nodes; legacy {r['legacy']}; versions {vers}"
        ev["react_version"] = ",".join(vers)
    if sig["preact"]["nodes"] or sig["preact"]["global"]:
        # a handful of Preact nodes usually means an embedded widget (e.g. DocSearch bundles Preact), not the page framework
        fw.append("Preact" if sig["preact"]["nodes"] >= 20 or sig["preact"]["global"] else "Preact(widget)")
        ev["Preact"] = f"__k vnode on {sig['preact']['nodes']} nodes"
    v = sig["vue"]
    datav = sum(c for k, c in attrnames.items() if k.startswith("data-v-"))
    if v["v3app"] or v["v3nodes"] or v["v2nodes"] or datav:
        if v["v2nodes"] and not v["v3app"]:
            fw.append("Vue2"); ev["vue_version"] = v.get("v2version") or ""
        else:
            fw.append("Vue3" if (v["v3app"] or v["v3nodes"]) else "Vue(data-v only)"); ev["vue_version"] = v.get("version") or ""
        ev["Vue"] = f"__vue_app__ {v['v3app']}, vue3 nodes {v['v3nodes']}, __vue__ {v['v2nodes']}, data-v-* attrs {datav}"
    ngattrs = sum(c for k, c in attrnames.items() if k.startswith("_ngcontent") or k.startswith("_nghost"))
    if sig["angular"]["ngVersion"] or ngattrs:
        fw.append("Angular"); ev["angular_version"] = sig["angular"]["ngVersion"] or ""; ev["Angular"] = f"ng-version={sig['angular']['ngVersion']}; _ngcontent attrs {ngattrs}"
    sv = cnt(r"^svelte-[a-z0-9]{4,}$")
    if sv or sig["svelte"]["versions"]:
        fw.append("Svelte"); ev["Svelte"] = f"svelte-* classes {sv}; window.__svelte {sig['svelte']['versions']}"
    s = sig["solid"]
    if s["hy"] or s["dataHk"] or s["delegated"]:
        fw.append("Solid"); ev["Solid"] = f"_$HY {s['hy']}; data-hk {s['dataHk']}; $$ delegated {s['delegated']}"
    if sig["lit"]["html"] or sig["lit"]["element"]:
        fw.append("Lit"); ev["Lit"] = f"litHtmlVersions {sig['lit']['html']}"
    if sig["jquery"]:
        fw.append("jQuery"); ev["jQuery"] = f"window.jQuery {sig['jquery']}"
    if sig.get("htmx"):
        fw.append("htmx")
    if sig.get("alpine"):
        fw.append("Alpine")
    if sig.get("ember"):
        fw.append("Ember")
    if sig.get("qwik"):
        fw.append("Qwik")
    gen = (sig.get("generator") or "")
    n = sig["next"]
    if n["res"] or n["nextData"] or n["nextF"]:
        meta.append("Next.js"); ev["Next.js"] = f"/_next/ resources {n['res']}; __NEXT_DATA__ {n['nextData']}; __next_f {n['nextF']}"
    nu = sig["nuxt"]
    if nu["res"] or nu["nuxtData"] or nu["nuxtRoot"] or nu["nuxtDataScript"]:
        meta.append("Nuxt"); ev["Nuxt"] = f"/_nuxt/ {nu['res']}; __NUXT__ {nu['nuxtData']}"
    a = sig["astro"]
    if a["islands"] or a["cid"] or a["res"] or gen.startswith("Astro"):
        meta.append("Astro"); ev["Astro"] = f"islands {a['islands']}; data-astro-cid {a['cid']}; /_astro/ {a['res']}; generator {gen[:30]}"
    if sig["sveltekit"]["res"] or sig["sveltekit"]["data"]:
        meta.append("SvelteKit")
    if sig.get("gatsby"):
        meta.append("Gatsby")
    if gen.lower().startswith("docusaurus"):
        meta.append("Docusaurus")
    if gen.lower().startswith("vitepress"):
        meta.append("VitePress")
    if sig.get("stencil", 0) > 5 and sig.get("shadowHosts", 0):
        meta.append("Stencil?")
    # css approaches
    n_tok = sum(tok.values())
    from classify import is_atomic
    n_atomic = sum(c for t, c in tok.items() if is_atomic(t) and not re.match(r"^(d|fw|fs|lh|g|gx|gy|align-items|justify-content|text-bg|position|vh|vw|mw|mh)-", t))
    tw_vars = var("--tw-") + sig.get("twInline", 0) + sig.get("twInSheets", 0)
    ev["atomic_share"] = round(n_atomic / n_tok, 3) if n_tok else None
    if tw_vars or (n_tok and n_atomic / n_tok >= 0.25 and n_atomic >= 50):
        css.append("Tailwind" if tw_vars else "atomic(utility-heavy)")
        ev["Tailwind"] = f"--tw- evidence {tw_vars}; atomic share {ev['atomic_share']}"
    if var("--un-"):
        css.append("UnoCSS")
    sc = cnt(r"^sc-[A-Za-z0-9]{4,}")
    if sc or any(k.startswith("data-styled") for k in sa):
        css.append("styled-components"); ev["styled-components"] = f"sc- classes {sc}; style attrs {[k for k in sa if k.startswith('data-styled')]}"
    emo = {k: c for k, c in sa.items() if k.startswith("data-emotion")}
    if emo:
        css.append("emotion"); ev["emotion"] = str(emo)
    jsx = cnt(r"^jsx-[0-9a-f]+$")
    if jsx:
        css.append("styled-jsx"); ev["styled-jsx"] = f"jsx-* classes {jsx}"
    cm = sum(c for t, c in tok.items() if (gen_rule(t) or "").startswith("css-modules"))
    if cm >= 3:
        css.append("CSS Modules"); ev["CSS Modules"] = f"Name_local__hash-style classes {cm}"
    if cnt(r"^(jss\d+|makeStyles-)") >= 3:
        css.append("JSS")
    # vanilla-extract prod classes are <file-scope hash><index> ("nb65gsc", "nb65gsf4", "_1l42be82"): many tokens share a
    # 6-char prefix. StyleX atomic classes are "x"+independent hash, so they do not form such families.
    hs = [t for t in tok if re.fullmatch(r"_?[a-z0-9]{6,10}", t) and re.search(r"\d", t) and re.search(r"[a-z]", t)]
    fam = collections.Counter(t.lstrip("_")[:6] for t in hs)
    fam_tok = sum(1 for t in hs if fam[t.lstrip("_")[:6]] >= 3)
    stylex = sum(c for t, c in tok.items() if re.fullmatch(r"x[a-z0-9]{5,9}", t) and re.search(r"\d", t) and fam[t[:6]] < 3)
    if stylex >= 20:
        css.append("StyleX"); ev["StyleX"] = f"x[hash] classes outside hash families {stylex}"
    ve = cnt(r"^[a-z][A-Za-z0-9]*_[A-Za-z0-9]+__[a-z0-9]{7,8}$")
    if ve >= 3 or fam_tok >= 30:
        css.append("vanilla-extract"); ev["vanilla-extract"] = f"debug-id classes {ve}; unique tokens in shared-prefix hash families {fam_tok} (families {sorted(k for k, v in fam.items() if v >= 3)[:6]})"
    from classify import PANDA_RX
    panda = sum(c for t, c in tok.items() if PANDA_RX.match(t))
    if panda >= 10:
        css.append("Panda"); ev["Panda"] = f"panda-style classes {panda}"
    bs_sig = cnt(r"^(navbar-expand(-\w+)?|navbar-(light|dark|default|inverse|nav|toggler|brand)|col-(xs|sm|md|lg|xl|xxl)-\d+|btn-(primary|secondary|default|outline-\w+|lg|sm)|container-fluid|form-control|dropdown-menu|nav-link|nav-item|list-group-item|glyphicon)$")
    bs_distinct = sum(1 for t in tok if re.match(r"^(navbar-expand(-\w+)?|navbar-(light|dark|default|inverse|nav|toggler|brand)|col-(xs|sm|md|lg|xl|xxl)-\d+|btn-(primary|secondary|default|outline-\w+|lg|sm)|container-fluid|form-control|dropdown-menu|nav-link|nav-item|list-group-item|glyphicon)$", t))
    if sig.get("bsBlue") or var("--bs-") or bs_distinct >= 3:
        css.append("Bootstrap"); ev["Bootstrap"] = f"--bs- vars {var('--bs-')}; bootstrap classes {bs_sig}; --breakpoint vars {var('--breakpoint-')}"
    # UI libraries
    is_react, is_vue, is_ng = "React" in fw or "Preact" in fw, any(x.startswith("Vue") for x in fw), "Angular" in fw
    ant = cnt(r"^ant-")
    if ant >= 5:
        lib = "antd" if is_react else "ant-design-vue" if is_vue else "ng-zorro-antd" if is_ng else "ant-*(framework?)"
        cssinjs = any(k.startswith("data-css-hash") or k.startswith("data-token-hash") for k in sa) or cnt(r"^css-(dev-only|var-)") > 0
        ui.append(lib); ev[lib] = f"ant- classes {ant}; cssinjs(v5+) {cssinjs}"
    el = cnt(r"^el-[a-z]")
    if el >= 5:
        lib = "element-plus" if ("Vue3" in fw or var("--el-")) else "element-ui" if "Vue2" in fw else "el-*(framework?)"
        ui.append(lib); ev[lib] = f"el- classes {el}; --el- vars {var('--el-')}"
    mui = cnt(r"^Mui[A-Z]")
    if mui >= 3:
        ui.append("MUI"); ev["MUI"] = f"Mui* classes {mui}"
    if cnt(r"^chakra-") >= 3 or var("--chakra-"):
        ui.append("Chakra"); ev["Chakra"] = f"chakra- classes {cnt(r'^chakra-')}; --chakra- vars {var('--chakra-')}"
    if cnt(r"^mantine-") >= 3 or cnt(r"^m_[0-9a-f]{8}$") >= 3 or var("--mantine-") or "data-mantine-color-scheme" in (sig.get("htmlAttrs") or {}):
        ui.append("Mantine"); ev["Mantine"] = f"mantine- {cnt(r'^mantine-')}; m_hash {cnt(r'^m_[0-9a-f]{8}$')}; vars {var('--mantine-')}"
    # mdc-* alone is MDC Web / Material Web Components (used e.g. by lit.dev), so Angular Material needs mat-* or --mat-*
    if cnt(r"^mat-") >= 3 or var("--mat-"):
        ui.append("Angular Material"); ev["Angular Material"] = f"mat-* classes {cnt(r'^mat-')}; --mat-* vars {var('--mat-')}; mdc-* classes {cnt(r'^mdc-')}"
    elif cnt(r"^mdc-") >= 3:
        ui.append("MDC Web"); ev["MDC Web"] = f"mdc-* classes {cnt(r'^mdc-')}"
    vt = cnt(r"^v-(application|app-bar|btn|list-item|navigation-drawer|main|toolbar|card|container|row|col|icon|menu|tabs?)$")
    if tok.get("v-application") or vt >= 5:
        ui.append("Vuetify"); ev["Vuetify"] = f"v- signature classes {vt}; v-application {tok.get('v-application', 0)}"
    if "Bootstrap" in css and "React" in fw:
        ui.append("react-bootstrap?")
    radix_ids = sum(1 for i in ids if i.startswith("radix-"))
    radix_attrs = sum(c for k, c in attrnames.items() if k.startswith("data-radix"))
    if radix_ids or radix_attrs:
        ui.append("Radix"); ev["Radix"] = f"radix- ids {radix_ids}; data-radix-* attrs {radix_attrs}"
    slot = attrnames.get("data-slot", 0)
    if slot >= 5:
        ui.append("shadcn(data-slot)"); ev["shadcn(data-slot)"] = f"data-slot attrs {slot}"
    hl = sum(1 for i in ids if i.startswith("headlessui-")) + attrnames.get("data-headlessui-state", 0)
    if hl:
        ui.append("Headless UI"); ev["Headless UI"] = f"headlessui ids/attrs {hl}"
    rac = attrnames.get("data-rac", 0) + sum(1 for i in ids if i.startswith("react-aria"))
    if rac:
        ui.append("React Aria"); ev["React Aria"] = f"data-rac / react-aria ids {rac}"
    if attrnames.get("data-scope", 0) >= 3 and attrnames.get("data-part", 0) >= 3:
        ui.append("Ark/Zag(data-scope/part)")
    if any(k.startswith("cssr-id") for k in sa) or cnt(r"^n-(config-provider|layout|menu|button|card)") >= 2:
        ui.append("naive-ui")
    if tok.get("p-component"):
        ui.append("Prime(primevue/react/ng)")
    if cnt(r"^q-(layout|btn|page|drawer|toolbar|header|item)") >= 3:
        ui.append("Quasar")
    if cnt(r"^arco-") >= 5:
        ui.append("Arco")
    if cnt(r"^t-(button|layout|menu|head-menu|default-menu|is-active|size-)") >= 3 or var("--td-"):
        ui.append("TDesign")
    if cnt(r"^van-") >= 5:
        ui.append("Vant")
    if cnt(r"^layui-") >= 5:
        ui.append("layui")
    if cnt(r"^ivu-") >= 5:
        ui.append("iView")
    if tags.get("nb-layout") or tags.get("nb-sidebar"):
        ui.append("Nebular")
    lte = sum(1 for t in tok if t in ("main-sidebar", "brand-link", "content-wrapper", "nav-sidebar", "main-header", "sidebar-mini", "control-sidebar", "app-sidebar", "sidebar-brand"))
    if lte >= 3:
        ui.append("AdminLTE-like"); ev["AdminLTE-like"] = f"distinct AdminLTE layout classes {lte}"
    if var("--tblr-"):
        ui.append("Tabler")
    if any(t.startswith("ion-") for t in tags):
        ui.append("Ionic")
    if cnt(r"^(fui-|___)") >= 5:
        ui.append("Fluent")
    return {"frameworks": fw, "meta": meta, "css": css, "ui": ui, "evidence": ev}


# expected tech (npm package, or admin template) -> runtime labels that count as a match. None = no runtime trace.
EXPECT = {
    "react": ["fw:React"], "next": ["meta:Next.js"], "preact": ["fw:Preact"], "vue": ["fw:Vue"], "jquery": ["fw:jQuery"],
    "solid-js": ["fw:Solid"], "astro": ["meta:Astro"], "svelte": ["fw:Svelte"], "lit": ["fw:Lit"], "@angular/core": ["fw:Angular"],
    "tailwindcss": ["css:Tailwind"], "styled-jsx": ["css:styled-jsx"], "sass": None, "less": None, "@emotion/react": ["css:emotion"],
    "styled-components": ["css:styled-components"], "bootstrap": ["css:Bootstrap"], "@vanilla-extract/css": ["css:vanilla-extract"],
    "@stylexjs/stylex": ["css:StyleX"], "@pandacss/dev": ["css:Panda"],
    "@radix-ui/react-dialog": ["ui:Radix"], "@mui/material": ["ui:MUI"], "@headlessui/react": ["ui:Headless UI"],
    "react-aria-components": ["ui:React Aria"], "antd": ["ui:antd"], "@mantine/core": ["ui:Mantine"],
    "@angular/material": ["ui:Angular Material"], "@chakra-ui/react": ["ui:Chakra"], "react-bootstrap": ["ui:react-bootstrap?"],
    "vuetify": ["ui:Vuetify"],
    "PanJiaChen/vue-element-admin": ["fw:Vue", "ui:element-ui"], "ColorlibHQ/AdminLTE": ["css:Bootstrap", "ui:AdminLTE-like"],
    "tabler/tabler": ["css:Bootstrap"], "ant-design/ant-design-pro": ["fw:React", "ui:antd"], "marmelab/react-admin": ["fw:React", "ui:MUI"],
    "akveo/ngx-admin": ["fw:Angular", "ui:Nebular"], "ColorlibHQ/gentelella": [], "PanJiaChen/vue-admin-template": ["fw:Vue", "ui:element-ui"],
    "lin-xin/vue-manage-system": ["fw:Vue", "ui:element-plus"], "satnaing/shadcn-admin": ["fw:React", "ui:Radix"],
}


def expected_match(tech, det):
    want = EXPECT.get(tech, "?")
    if want == "?":
        return "unknown-mapping"
    if want is None:
        return "n/a(compile-time only)"
    if not want:
        return "n/a(no library expected)"
    have = {"fw": det["frameworks"], "meta": det["meta"], "css": det["css"], "ui": det["ui"]}
    miss = [w for w in want if not any(x == w.split(":", 1)[1] or x.startswith(w.split(":", 1)[1]) for x in have[w.split(":")[0]])]
    return "yes" if not miss else "no(missing " + ",".join(w.split(":", 1)[1] for w in miss) + ")"


LIBKEY = {"Vuetify": "vuetify", "naive-ui": "naive-ui", "Prime(primevue/react/ng)": "prime", "Quasar": "quasar", "TDesign": "tdesign", "Bootstrap": "bootstrap"}


def libs_for_classify(det):
    s = set()
    for x in det["ui"] + det["css"]:
        if x in LIBKEY:
            s.add(LIBKEY[x])
    return s


# ----------------------------------------------------------------------------------------------------------------
# metrics
# ----------------------------------------------------------------------------------------------------------------
CATS = ("generated", "library", "atomic", "semantic")
IDCATS = ("auto", "counter", "semantic")


def class_stats(els, libs, cache):
    occ = collections.Counter(); uniq = collections.defaultdict(set); rules = collections.Counter()
    for e in els:
        toks = e.get("c") or []
        for t in toks:
            k = (t, tuple(toks) if t[0:1].isalpha() and re.fullmatch(r"[A-Za-z]{5,8}", t) else ())
            if k not in cache:
                cache[k] = classify_class(t, toks, libs)
            cat, rule = cache[k]
            occ[cat] += 1; uniq[cat].add(t); rules[rule] += 1
    n = sum(occ.values())
    out = {"n_tokens": n, "n_unique": sum(len(v) for v in uniq.values())}
    for c in CATS:
        out[f"pct_{c}"] = pct(occ[c], n)
    return out, rules


def id_stats(els):
    occ = collections.Counter(); rules = collections.Counter()
    for e in els:
        if "id" in e and e["id"].strip():
            c, r = classify_id(e["id"])
            occ[c] += 1; rules[r] += 1
    n = sum(occ.values())
    out = {"n_ids": n, "pct_el_with_id": pct(n, len(els))}
    for c in IDCATS:
        out[f"pct_{c}"] = pct(occ[c], n)
    return out, rules


def has_nonhash_class(e):
    return any(gen_rule(t, e.get("c") or []) is None for t in (e.get("c") or []))


def inter_stats(els, visible_only=True):
    I = [e for e in els if e.get("ir") and (e.get("v") or not visible_only)]
    n = len(I)
    out = {"n": n}
    if not n:
        return out
    a = lambda e: e.get("a") or {}
    out["pct_testid"] = pct(sum(1 for e in I if any(k in a(e) for k in TESTID_STRICT)), n)
    out["pct_testid_broad"] = pct(sum(1 for e in I if any(TESTID_BROAD_RX.match(k) for k in a(e))), n)
    axd = [e for e in I if "ax" in e]
    out["ax_coverage"] = pct(len(axd), n)
    named = [e for e in axd if (e["ax"].get("name") or "").strip()]
    out["pct_named"] = pct(len(named), len(axd))
    src = collections.Counter()
    for e in named:
        s = e["ax"].get("src") or "other"
        s = {"labelfor": "label", "labelwrapped": "label", "label": "label", "contents": "text", "aria-labelledby": "aria-labelledby",
             "aria-label": "aria-label", "title": "title", "alt": "alt", "placeholder": "placeholder", "aria-placeholder": "placeholder"}.get(s, "other")
        src[s] += 1
    for s in ("aria-label", "aria-labelledby", "text", "title", "alt", "label", "placeholder", "other"):
        out[f"src_{s}"] = pct(src[s], len(named))
    bl = [e for e in axd if (e["ax"].get("role") in ("button", "link")) or (e["tag"] in ("button",) or (e["tag"] == "a" and "href" in a(e)))]
    out["n_button_link"] = len(bl)
    out["pct_button_link_unnamed"] = pct(sum(1 for e in bl if not (e["ax"].get("name") or "").strip()), len(bl))
    out["pct_pseudo_cursor"] = pct(sum(1 for e in I if e["ir"] == "pseudo"), n)
    out["pct_role_generic"] = pct(sum(1 for e in axd if e["ax"].get("role") in (None, "generic", "none", "presentation", "StaticText", "InlineTextBox", "LabelText", "paragraph", "listitem", "image", "img", "Section", "group") and e["tag"] not in ("input", "select", "textarea")), len(axd))
    out["pct_has_id"] = pct(sum(1 for e in I if (e.get("id") or "").strip()), n)
    out["pct_semantic_id"] = pct(sum(1 for e in I if (e.get("id") or "").strip() and classify_id(e["id"])[0] == "semantic"), n)
    out["pct_nonhash_class"] = pct(sum(1 for e in I if has_nonhash_class(e)), n)
    links = [e for e in I if e["tag"] == "a" or (e.get("ax") or {}).get("role") == "link"]
    out["n_links"] = len(links)
    out["pct_link_href"] = pct(sum(1 for e in links if (a(e).get("href") or "").strip() not in ("", "#") and not (a(e).get("href") or "").startswith("javascript:")), len(links))
    return out


def align(els1, els2, subset):
    def keyed(els):
        d = {}; seen = collections.Counter()
        for e in els:
            if not subset(e):
                continue
            k = (e["tag"], e.get("t", ""), (e.get("a") or {}).get("href", ""))
            seen[k] += 1
            d[k + (seen[k],)] = e
        return d
    a, b = keyed(els1), keyed(els2)
    common = [k for k in a if k in b]
    return a, b, common


def stability(r1, r2, subset):
    A, B, common = align(r1["elements"], r2["elements"], subset)
    out = {"n_a": len(A), "n_b": len(B), "aligned": len(common), "unmatched_pct": pct(len(A) + len(B) - 2 * len(common), len(A) + len(B))}
    ch = collections.Counter(); tot = collections.Counter()
    tokcat_tot = collections.Counter(); tokcat_ch = collections.Counter()
    idcat_tot = collections.Counter(); idcat_ch = collections.Counter()
    examples = collections.defaultdict(list)
    for k in common:
        x, y = A[k], B[k]
        ix, iy = x.get("id"), y.get("id")
        if ix or iy:
            tot["id"] += 1
            c = classify_id(ix or iy)[0]
            idcat_tot[c] += 1
            if ix != iy:
                ch["id"] += 1; idcat_ch[c] += 1
                if len(examples["id"]) < 5:
                    examples["id"].append(f"{ix} -> {iy}")
        cx, cy = set(x.get("c") or []), set(y.get("c") or [])
        if cx or cy:
            tot["class"] += 1
            if cx != cy:
                ch["class"] += 1
                if len(examples["class"]) < 5:
                    examples["class"].append(f"{sorted(cx - cy)[:3]} -> {sorted(cy - cx)[:3]}")
            for t in cx:
                cat = classify_class(t, list(cx), set())[0]
                tokcat_tot[cat] += 1
                if t not in cy:
                    tokcat_ch[cat] += 1
        ax_ = {k2: v for k2, v in (x.get("a") or {}).items() if k2.startswith("aria-")}
        ay_ = {k2: v for k2, v in (y.get("a") or {}).items() if k2.startswith("aria-")}
        if ax_ or ay_:
            tot["aria"] += 1
            if ax_ != ay_:
                ch["aria"] += 1
                if len(examples["aria"]) < 5:
                    diff = {k2: (ax_.get(k2), ay_.get(k2)) for k2 in set(ax_) | set(ay_) if ax_.get(k2) != ay_.get(k2)}
                    examples["aria"].append(str(diff)[:160])
            rx_ = {k2: v for k2, v in ax_.items() if k2 in IDREF_ATTRS}
            ry_ = {k2: v for k2, v in ay_.items() if k2 in IDREF_ATTRS}
            if rx_ or ry_:
                tot["aria_idref"] += 1
                if rx_ != ry_:
                    ch["aria_idref"] += 1
            nx_ = {k2: v for k2, v in ax_.items() if k2 not in IDREF_ATTRS}
            ny_ = {k2: v for k2, v in ay_.items() if k2 not in IDREF_ATTRS}
            if nx_ or ny_:
                tot["aria_other"] += 1
                if nx_ != ny_:
                    ch["aria_other"] += 1
        dx = {k2 for k2 in (x.get("a") or {}) if k2.startswith("data-v-")}
        dy = {k2 for k2 in (y.get("a") or {}) if k2.startswith("data-v-")}
        if dx or dy:
            tot["data_v"] += 1
            if dx != dy:
                ch["data_v"] += 1
        tx = {k2: v for k2, v in (x.get("a") or {}).items() if k2 in TESTID_STRICT}
        ty = {k2: v for k2, v in (y.get("a") or {}).items() if k2 in TESTID_STRICT}
        if tx or ty:
            tot["testid"] += 1
            if tx != ty:
                ch["testid"] += 1
        if "ax" in x and "ax" in y:
            tot["name"] += 1
            if (x["ax"].get("name") or "") != (y["ax"].get("name") or ""):
                ch["name"] += 1
                if len(examples["name"]) < 5:
                    examples["name"].append(f"{x['ax'].get('name')!r} -> {y['ax'].get('name')!r}")
        hx, hy = (x.get("a") or {}).get("href"), (y.get("a") or {}).get("href")
    for k in ("id", "class", "aria", "aria_idref", "aria_other", "data_v", "testid", "name"):
        out[f"{k}_n"] = tot[k]
        out[f"{k}_chg_pct"] = pct(ch[k], tot[k])
    for c in CATS:
        out[f"tok_{c}_n"] = tokcat_tot[c]
        out[f"tok_{c}_chg_pct"] = pct(tokcat_ch[c], tokcat_tot[c])
    return out, {"tokcat_tot": tokcat_tot, "tokcat_ch": tokcat_ch, "idcat_tot": idcat_tot, "idcat_ch": idcat_ch, "tot": tot, "ch": ch, "examples": dict(examples)}


def text_similarity(a, b):
    if a is None or b is None:
        return None, None
    la, lb = a.splitlines(), b.splitlines()
    sm = difflib.SequenceMatcher(None, la, lb, autojunk=False)
    changed = sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal")
    return round(sm.ratio(), 4), changed


REF_RX = re.compile(r'^\s*- (?P<role>[\w-]+)(?: "(?P<name>(?:[^"\\]|\\.)*)")?.*?\[ref=(?P<ref>[ef]\d+(?:e\d+)?)\]')


def mcp_refs(a, b):
    def parse(s):
        d = {}; seen = collections.Counter()
        for line in s.splitlines():
            m = REF_RX.match(line)
            if m:
                k = (m.group("role"), m.group("name") or "")
                seen[k] += 1
                d[k + (seen[k],)] = m.group("ref")
        return d
    if a is None or b is None:
        return None, None, None
    A, B = parse(a), parse(b)
    common = [k for k in A if k in B]
    same = sum(1 for k in common if A[k] == B[k])
    return len(common), pct(same, len(common)), (len(A), len(B))


# ----------------------------------------------------------------------------------------------------------------
def main():
    sites = list(csv.DictReader(open(SITES)))
    rows = []
    agg_stab = {"r1r2": collections.defaultdict(collections.Counter), "r1r3": collections.defaultdict(collections.Counter)}
    stab_examples = collections.defaultdict(list)
    token_pool = []  # for audit + examples: (slug, token, category, rule, tag, siblings)
    tok_by_site = {}
    for s in sites:
        slug = s["slug"]
        mp = os.path.join(RAW, slug, "meta.json")
        row = {k: s.get(k, "") for k in ("slug", "group", "category", "tech", "url", "expected_tech", "sampling")}
        if not os.path.exists(mp):
            row["status"] = "not-run"; rows.append(row); continue
        meta = json.load(open(mp))
        row["status"] = meta.get("result", "")
        r1 = load(slug, "run1")
        if not r1:
            rows.append(row); continue
        r2, r3 = load(slug, "run2"), load(slug, "run3")
        row["http"] = meta["runs"].get("run1", {}).get("http")
        row["final_url"] = r1.get("finalUrl")
        row["networkidle_log"] = ";".join(x for x in meta["runs"]["run1"].get("log", []) if "networkidle" in x or "quiet" in x)[:120]
        det = detect(r1)
        row["det_framework"] = "+".join(det["frameworks"]); row["det_meta"] = "+".join(det["meta"])
        row["det_css"] = "+".join(det["css"]); row["det_ui"] = "+".join(det["ui"])
        row["expected_match"] = expected_match(s.get("tech", ""), det)
        for k in ("react_version", "vue_version", "angular_version", "atomic_share"):
            row[k] = det["evidence"].get(k, "")
        row["evidence"] = json.dumps({k: v for k, v in det["evidence"].items() if k not in ("react_version", "vue_version", "angular_version", "atomic_share")}, ensure_ascii=False)[:600]
        libs = libs_for_classify(det)
        els = r1["elements"]
        sk = [e for e in els if "sk" in e]
        row["n_elements"] = len(els); row["n_skeleton_elements"] = len(sk)
        roots = r1["skeleton"]["roots"]
        rule_c = collections.Counter(("class" if r["rules"][0].startswith("class~") else r["rules"][0]) for r in roots)
        row["skeleton_roots"] = len(roots)
        row["skeleton_rules"] = ";".join(f"{k}:{v}" for k, v in rule_c.most_common()) or "none"
        cache = {}
        cs, crules = class_stats(els, libs, cache)
        for k, v in cs.items():
            row[f"page_class_{k}"] = v
        cs2, _ = class_stats(sk, libs, cache)
        for k, v in cs2.items():
            row[f"sk_class_{k}"] = v
        row["top_class_rules"] = ";".join(f"{k}:{v}" for k, v in crules.most_common() if k not in ("other", "atomic"))[:200]
        ids, irules = id_stats(els)
        for k, v in ids.items():
            row[f"page_id_{k}"] = v
        ids2, _ = id_stats(sk)
        for k, v in ids2.items():
            row[f"sk_id_{k}"] = v
        row["top_id_rules"] = ";".join(f"{k}:{v}" for k, v in irules.most_common() if k)[:200]
        for k, v in inter_stats(els).items():
            row[f"inter_{k}"] = v
        for k, v in inter_stats(sk).items():
            row[f"sk_inter_{k}"] = v
        row["inter_hidden_n"] = sum(1 for e in els if e.get("ir") and not e.get("v"))
        # token pool
        seen = set()
        for e in els:
            toks = e.get("c") or []
            for t in toks:
                if t in seen:
                    continue
                seen.add(t)
                cat, rule = classify_class(t, toks, libs)
                token_pool.append((slug, t, cat, rule, e["tag"], " ".join(toks[:8]), "+".join(sorted(libs)), 1 if "sk" in e else 0))
        # stability
        for lab, rb in (("r1r2", r2), ("r1r3", r3)):
            if not rb:
                continue
            if lab == "r1r3":
                run3 = meta["runs"].get("run3", {})
                row["run3_spa"] = run3.get("spa"); row["run3_link"] = (run3.get("choice") or {}).get("text", "")
                row["run3_back"] = run3.get("backMethod"); row["run3_returned"] = run3.get("endUrl") == run3.get("startUrl")
            st, raw = stability(r1, rb, lambda e: "sk" in e)
            for k, v in st.items():
                row[f"{lab}_sk_{k}"] = v
            stp, rawp = stability(r1, rb, lambda e: True)
            for k in ("aligned", "unmatched_pct", "id_n", "id_chg_pct", "class_n", "class_chg_pct", "aria_n", "aria_chg_pct", "name_n", "name_chg_pct"):
                row[f"{lab}_page_{k}"] = stp.get(k)
            include = lab == "r1r2" or row.get("run3_spa")
            if include:
                for kk in ("tokcat_tot", "tokcat_ch", "idcat_tot", "idcat_ch", "tot", "ch"):
                    agg_stab[lab][kk + "|sk"].update(raw[kk])
                    agg_stab[lab][kk + "|page"].update(rawp[kk])
                for kind, exs in rawp["examples"].items():
                    for x in exs[:2]:
                        stab_examples[(lab, kind)].append(f"{slug}: {x}")
            other = "run2" if lab == "r1r2" else "run3"
            sim, nch = text_similarity(read_text(slug, "run1.aria.yml"), read_text(slug, f"{other}.aria.yml"))
            row[f"{lab}_aria_body_similarity"] = sim; row[f"{lab}_aria_body_changed_lines"] = nch
            ska = "\n".join(x or "" for x in r1.get("skeletonAria", [])); skb = "\n".join(x or "" for x in rb.get("skeletonAria", []))
            sim2, nch2 = text_similarity(ska, skb)
            row[f"{lab}_aria_sk_similarity"] = sim2; row[f"{lab}_aria_sk_changed_lines"] = nch2
            nref, same, sizes = mcp_refs(read_text(slug, "run1.aria_ai.yml"), read_text(slug, f"{other}.aria_ai.yml"))
            row[f"{lab}_mcpref_matched"] = nref; row[f"{lab}_mcpref_same_pct"] = same
        rows.append(row)
        print(slug, row.get("status"), row.get("det_framework"), row.get("det_ui"), file=sys.stderr)

    # ---- write site_metrics.csv
    keys = []
    for r in rows:
        for k in r:
            if k not in keys:
                keys.append(k)
    with open(os.path.join(RES, "site_metrics.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys); w.writeheader()
        for r in rows:
            w.writerow(r)
    ok = [r for r in rows if "n_elements" in r]

    # ---- stability by category (pooled over sites)
    with open(os.path.join(RES, "stability_by_category.csv"), "w", newline="") as f:
        w = csv.writer(f); w.writerow(["comparison", "region", "kind", "category", "n", "changed", "changed_pct"])
        for lab in ("r1r2", "r1r3"):
            for reg in ("sk", "page"):
                A = agg_stab[lab]
                for c in CATS:
                    n, chg = A[f"tokcat_tot|{reg}"][c], A[f"tokcat_ch|{reg}"][c]
                    w.writerow([lab, reg, "class_token", c, n, chg, pct(chg, n)])
                for c in IDCATS:
                    n, chg = A[f"idcat_tot|{reg}"][c], A[f"idcat_ch|{reg}"][c]
                    w.writerow([lab, reg, "id", c, n, chg, pct(chg, n)])
                for k in ("id", "class", "aria", "aria_idref", "aria_other", "data_v", "testid", "name"):
                    n, chg = A[f"tot|{reg}"][k], A[f"ch|{reg}"][k]
                    w.writerow([lab, reg, "element_attr", k, n, chg, pct(chg, n)])
    json.dump({f"{k[0]}|{k[1]}": v[:40] for k, v in stab_examples.items()}, open(os.path.join(RES, "stability_examples.json"), "w"), ensure_ascii=False, indent=1)

    # ---- by_tech.csv
    groups = collections.defaultdict(list)
    for r in ok:
        groups[("all", "all")].append(r)
        groups[("group", r["group"])].append(r)
        for kind, col in (("framework", "det_framework"), ("meta", "det_meta"), ("css", "det_css"), ("ui", "det_ui")):
            for x in (r.get(col) or "").split("+"):
                if x:
                    groups[(kind, x)].append(r)
        if not r.get("det_framework"):
            groups[("framework", "(none detected)")].append(r)
    metrics = ["page_class_pct_generated", "page_class_pct_library", "page_class_pct_atomic", "page_class_pct_semantic",
               "sk_class_pct_generated", "sk_class_pct_library", "sk_class_pct_atomic", "sk_class_pct_semantic",
               "page_id_pct_el_with_id", "page_id_pct_auto", "page_id_pct_counter", "page_id_pct_semantic", "sk_id_pct_auto",
               "inter_n", "inter_pct_testid", "inter_pct_testid_broad", "inter_pct_named", "inter_src_text", "inter_src_aria-label",
               "inter_pct_button_link_unnamed", "inter_pct_pseudo_cursor", "inter_pct_role_generic", "inter_pct_has_id", "inter_pct_semantic_id",
               "inter_pct_nonhash_class", "inter_pct_link_href",
               "sk_inter_n", "sk_inter_pct_testid", "sk_inter_pct_named", "sk_inter_pct_button_link_unnamed", "sk_inter_pct_role_generic", "sk_inter_pct_semantic_id", "sk_inter_pct_nonhash_class",
               "r1r2_sk_unmatched_pct", "r1r2_sk_id_chg_pct", "r1r2_sk_class_chg_pct", "r1r2_sk_tok_generated_chg_pct", "r1r2_sk_aria_chg_pct", "r1r2_sk_name_chg_pct",
               "r1r2_aria_body_similarity", "r1r2_aria_sk_similarity", "r1r2_mcpref_same_pct",
               "r1r3_sk_unmatched_pct", "r1r3_sk_id_chg_pct", "r1r3_sk_class_chg_pct", "r1r3_sk_aria_chg_pct", "r1r3_sk_name_chg_pct", "r1r3_aria_sk_similarity", "r1r3_mcpref_same_pct"]
    with open(os.path.join(RES, "by_tech.csv"), "w", newline="") as f:
        w = csv.writer(f)
        hdr = ["group_type", "group", "n_sites", "sites"]
        for m in metrics:
            hdr += [f"{m}__median", f"{m}__min", f"{m}__max", f"{m}__n"]
        w.writerow(hdr)
        order = {"all": 0, "group": 1, "framework": 2, "meta": 3, "css": 4, "ui": 5}
        for (kind, name), rs in sorted(groups.items(), key=lambda x: (order[x[0][0]], -len(x[1]), x[0][1])):
            line = [kind, name, len(rs), ";".join(r["slug"] for r in rs)[:500]]
            for m in metrics:
                vals = [float(r[m]) for r in rs if r.get(m) not in (None, "", "None")]
                if m.startswith("r1r3"):
                    vals = [float(r[m]) for r in rs if r.get(m) not in (None, "", "None") and r.get("run3_spa") is True]
                if vals:
                    line += [round(statistics.median(vals), 2), round(min(vals), 2), round(max(vals), 2), len(vals)]
                else:
                    line += ["", "", "", 0]
            w.writerow(line)

    # ---- token examples per category & audit sample
    random.seed(20261210)
    bycat = collections.defaultdict(list)
    for t in token_pool:
        bycat[t[2]].append(t)
    with open(os.path.join(RES, "audit", "class_audit_sample.csv"), "w", newline="") as f:
        w = csv.writer(f); w.writerow(["audit_id", "predicted_category", "rule", "token", "site", "tag", "element_classes", "libs_detected", "in_skeleton"])
        k = 0
        for c in CATS:
            pool = bycat[c]
            for t in random.sample(pool, min(50, len(pool))):
                k += 1
                w.writerow([k, c, t[3], t[1], t[0], t[4], t[5], t[6], t[7]])
    with open(os.path.join(RES, "token_examples.csv"), "w", newline="") as f:
        w = csv.writer(f); w.writerow(["category", "rule", "n_sites", "examples"])
        rule_sites = collections.defaultdict(set); rule_ex = collections.defaultdict(list)
        for t in token_pool:
            rule_sites[(t[2], t[3])].add(t[0])
            if len(rule_ex[(t[2], t[3])]) < 12 and t[1] not in rule_ex[(t[2], t[3])]:
                rule_ex[(t[2], t[3])].append(f"{t[1]} ({t[0]})")
        for (c, rule), ss in sorted(rule_sites.items(), key=lambda x: (x[0][0], -len(x[1]))):
            w.writerow([c, rule, len(ss), " | ".join(rule_ex[(c, rule)])])
    print("sites analysed:", len(ok), "of", len(rows), file=sys.stderr)


if __name__ == "__main__":
    main()
