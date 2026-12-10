#!/usr/bin/env python3
"""Step 2: build data/sites.csv from rankings + harvested showcase pools, with a fixed random seed.

Round 1 (`python3 scripts/sample_sites.py round1`):
  - official/docs site: one per top-10 technology (docs_site if given, else official_site) – fixed rule, no sampling
  - production sites: pool = harvested candidates (data/showcase_{A,B,C}.json) after mechanical filters
      * @angular/core: entries flagged angularjs_legacy (AngularJS 1.x is a different package) are dropped
      * dedupe by brand label (see brand(): ccTLD second levels and hosting platforms handled); hosts already used by an official/admin sample or by an earlier
        technology (processing order = category A,B,C then rank) are skipped
    order = random.Random(f"{SEED}|{package}").shuffle(pool)   (independent stream per technology)
    walk the order; pre-check each URL with an HTTP GET (curl, 20s, follow redirects):
      dead (DNS/connect error, timeout, 404/410, 5xx except 503) -> skip, record
      otherwise (incl. 403/429/503 which may be bot protection: the browser run decides) -> take
    take the first 2.
  - admin demos: the usable rows of data/admin_candidates.csv
Round 2+ (`python3 scripts/sample_sites.py replace`): for each technology whose production sample was blocked or
  failed in the browser run (raw/<slug>/meta.json), continue walking the same seeded order and append replacements.
Everything (order, pre-check result, reason for skipping) is written to data/sample_order.json.
"""
import csv, json, os, random, re, subprocess, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = 20261210
D = lambda *p: os.path.join(ROOT, *p)
FIELDS = ["slug", "url", "measure_url", "login_action", "login_selector", "login_fill", "group", "category", "tech",
          "expected_tech", "source", "sampling", "notes"]


HOSTED_SUFFIXES = ("vercel.app", "netlify.app", "pages.dev", "web.app", "github.io", "herokuapp.com", "firebaseapp.com",
                   "gitlab.io", "surge.sh", "onrender.com", "fly.dev", "workers.dev", "azurewebsites.net", "webflow.io", "framer.website")


def brand(u):
    """registrable-name label used for de-duplication: listado.mercadolibre.com.co and .com.ar -> 'mercadolibre';
    x.vercel.app -> 'x' (hosting platforms are treated as public suffixes)."""
    h = host(u)
    for suf in HOSTED_SUFFIXES:
        if h.endswith("." + suf):
            return h[: -len(suf) - 1].split(".")[-1]
    labels = h.split(".")
    if len(labels) >= 3 and labels[-2] in ("com", "co", "org", "net", "gov", "ac", "edu", "or", "ne", "go") and len(labels[-1]) == 2:
        return labels[-3]
    return labels[-2] if len(labels) >= 2 else h


def host(u):
    h = urllib.parse.urlparse(u if "://" in u else "https://" + u).hostname or ""
    return re.sub(r"^www\.", "", h.lower())


def slugify(u, prefix=""):
    p = urllib.parse.urlparse(u)
    s = re.sub(r"^www\.", "", (p.hostname or "").lower())
    path = re.sub(r"[^a-z0-9]+", "-", (p.path or "").lower()).strip("-")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    if path and len(path) < 30:
        s += "--" + path
    return (prefix + s)[:70]


def precheck(url):
    try:
        r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-L", "--max-time", "20", "-w", "%{http_code} %{url_effective}",
                            "-A", "Mozilla/5.0 (dom-stability-study precheck)", url], capture_output=True, text=True, timeout=30)
        code, eff = (r.stdout.split(" ", 1) + [""])[:2]
        code = int(code or 0)
    except Exception as e:
        return {"ok": False, "code": 0, "why": "exception " + str(e)[:80]}
    if code == 0:
        return {"ok": False, "code": 0, "why": "connect/dns/timeout"}
    if code in (404, 410) or (code >= 500 and code != 503):
        return {"ok": False, "code": code, "why": f"http {code}"}
    return {"ok": True, "code": code, "final": eff}


def load_top10():
    top = []
    for r in csv.DictReader(open(D("data/rankings.csv"))):
        if r["in_top10"] == "True":
            top.append((r["category"], int(r["rank_in_category"]), r["package"]))
    return sorted(top)


def load_showcases():
    sc = {}
    for c in "ABC":
        p = D(f"data/showcase_{c}.json")
        if os.path.exists(p):
            for k, v in json.load(open(p))["technologies"].items():
                sc[v.get("package", k)] = v
                sc[k] = v
    return sc


def admin_rows():
    rows = []
    for r in csv.DictReader(open(D("data/admin_candidates.csv"))):
        if r["status"] != "usable":
            continue
        name = r["repo"].split("/")[1].lower()
        fill = ""
        if r["login_action"] == "fill_public_and_click":
            # public demo credentials printed on the login page (react-admin: demo/demo)
            user, pw = (r["public_credentials"].split(" ")[0].split("/") + [""])[:2]
            fill = json.dumps([["input[name=username]", user], ["input[name=password]", pw]])
        sel = r["login_selector"].split(" (")[0].strip()
        rows.append({"slug": "admin-" + re.sub(r"[^a-z0-9]+", "-", name), "url": r["measure_url"] if r["login_action"] in ("none", "deep_link") else r["measure_url"] or r["demo_url"],
                     "measure_url": "", "login_action": r["login_action"] if r["login_action"] not in ("none", "deep_link") else "",
                     "login_selector": sel if r["login_action"] not in ("none", "deep_link") else "", "login_fill": fill,
                     "group": "admin", "category": "admin", "tech": r["repo"],
                     "expected_tech": f"{r['expected_framework']} | {r['expected_ui_lib']}", "source": f"GitHub stars {r['stars']} ({r['stars_source']})",
                     "sampling": f"admin: top usable by stars (rank {r['rank_by_stars']} in search union)", "notes": r["notes"][:200]})
    return rows


def round1():
    top = load_top10()
    sc = load_showcases()
    rows = admin_rows()
    used_hosts = {brand(r["url"]) for r in rows}
    order_log = {"seed": SEED, "rng": "random.Random(f'{SEED}|{package}').shuffle", "technologies": {}}
    # official/docs sites first (fixed rule)
    for cat, rank, pkg in top:
        v = sc.get(pkg)
        if not v:
            order_log["technologies"][pkg] = {"error": "no showcase entry"}
            continue
        off = v.get("docs_site") or v.get("official_site")
        if v.get("docs_site") and v.get("official_site") and host(v["docs_site"]) != host(v["official_site"]):
            off = v["docs_site"]
        note = ""
        if "github.com" in off:
            note = "官网/文档只在 GitHub 上；本会话代理禁止访问 github.com，无法测量"
        rows.append({"slug": slugify(off, "off-"), "url": off, "measure_url": "", "login_action": "", "login_selector": "", "login_fill": "",
                     "group": "official", "category": cat, "tech": pkg, "expected_tech": pkg, "source": "official/docs site (from showcase harvest)",
                     "sampling": "fixed: docs_site if present else official_site", "notes": note})
        used_hosts.add(brand(off))
    # production samples
    for cat, rank, pkg in top:
        v = sc.get(pkg) or {}
        pool = []
        seen = set()
        for c in v.get("candidates", []):
            if pkg == "@angular/core" and c.get("angularjs_legacy"):
                continue
            u = c["url"] if "://" in c["url"] else "https://" + c["url"]
            h = host(u)
            if not h or h in seen:
                continue
            seen.add(h)
            pool.append({**c, "url": u, "host": h})
        rng = random.Random(f"{SEED}|{pkg}")
        order = pool[:]
        rng.shuffle(order)
        log = []
        taken = 0
        for k, c in enumerate(order):
            entry = {"pos": k + 1, "url": c["url"], "name": c.get("name"), "source_url": c.get("source_url")}
            if taken >= 2:
                entry["status"] = "not-reached"
                log.append(entry)
                continue
            if brand(c["url"]) in used_hosts:
                entry["status"] = "skip-duplicate-host"
                log.append(entry)
                continue
            pc = precheck(c["url"])
            entry["precheck"] = pc
            if not pc["ok"]:
                entry["status"] = "skip-precheck-" + pc["why"]
                log.append(entry)
                continue
            entry["status"] = "taken-round1"
            taken += 1
            used_hosts.add(brand(c["url"]))
            rows.append({"slug": slugify(c["url"], "p-"), "url": c["url"], "measure_url": "", "login_action": "", "login_selector": "", "login_fill": "",
                         "group": "production", "category": cat, "tech": pkg, "expected_tech": pkg, "source": c.get("source_url", ""),
                         "sampling": f"seed={SEED} pos {k + 1}/{len(order)}", "notes": (c.get("name") or "")[:80]})
            log.append(entry)
        order_log["technologies"][pkg] = {"category": cat, "rank": rank, "pool_size": len(order), "order": log}
        print(cat, rank, pkg, "pool", len(order), "taken", taken, file=sys.stderr)
    json.dump(order_log, open(D("data/sample_order.json"), "w"), ensure_ascii=False, indent=1)
    write_sites(rows)


def write_sites(rows):
    with open(D("data/sites.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k, "") for k in FIELDS})


def replace():
    rows = list(csv.DictReader(open(D("data/sites.csv"))))
    order_log = json.load(open(D("data/sample_order.json")))
    used_hosts = {brand(r["url"]) for r in rows}

    def ok(slug):
        p = D("raw", slug, "meta.json")
        if not os.path.exists(p):
            return None
        m = json.load(open(p))
        return m.get("runs", {}).get("run1", {}).get("status") == "captured"

    added = 0
    for pkg, info in order_log["technologies"].items():
        if "order" not in info:
            continue
        prod = [r for r in rows if r["group"] == "production" and r["tech"] == pkg]
        good = [r for r in prod if ok(r["slug"])]
        pending = [r for r in prod if ok(r["slug"]) is None]
        need = 2 - len(good) - len(pending)
        if need <= 0:
            continue
        failed = [r["slug"] for r in prod if ok(r["slug"]) is False]
        for e in info["order"]:
            if need <= 0:
                break
            if e["status"] != "not-reached":
                continue
            h = brand(e["url"])
            if h in used_hosts:
                e["status"] = "skip-duplicate-host"
                continue
            pc = precheck(e["url"])
            e["precheck"] = pc
            if not pc["ok"]:
                e["status"] = "skip-precheck-" + pc["why"]
                continue
            e["status"] = "taken-replacement"
            used_hosts.add(h)
            need -= 1
            added += 1
            rows.append({"slug": slugify(e["url"], "p-"), "url": e["url"], "measure_url": "", "login_action": "", "login_selector": "", "login_fill": "",
                         "group": "production", "category": info["category"], "tech": pkg, "expected_tech": pkg, "source": e.get("source_url") or "",
                         "sampling": f"seed={SEED} pos {e['pos']}/{info['pool_size']} (replacement for {','.join(failed)})", "notes": (e.get("name") or "")[:80]})
        print(pkg, "replacements needed/remaining", need, file=sys.stderr)
    json.dump(order_log, open(D("data/sample_order.json"), "w"), ensure_ascii=False, indent=1)
    write_sites(rows)
    print("added", added, file=sys.stderr)


if __name__ == "__main__":
    {"round1": round1, "replace": replace}[sys.argv[1]]()
