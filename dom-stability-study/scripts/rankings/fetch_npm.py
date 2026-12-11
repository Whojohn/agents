#!/usr/bin/env python3
"""Stage 1: fetch npm registry metadata + last-month downloads for all candidates. Rerunnable (cached unless --force)."""
import json, os, sys, time, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(__file__))
from candidates import CANDS
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
RAW = f"{ROOT}/data/raw_api"
force = "--force" in sys.argv
def fn(p): return p.replace("/", "__")
def get(url):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "research-script"}), timeout=30) as r:
                return r.status, r.read().decode()
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode()
        except Exception as e:
            err = str(e); time.sleep(2)
    return 0, json.dumps({"error": err})
pkgs = sorted({c[1] for c in CANDS})
for p in pkgs:
    q = urllib.parse.quote(p, safe="@")
    f1 = f"{RAW}/npm_downloads/{fn(p)}.json"
    if force or not os.path.exists(f1):
        s, b = get(f"https://api.npmjs.org/downloads/point/last-month/{q}")
        json.dump({"http": s, "fetched_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "url": f"https://api.npmjs.org/downloads/point/last-month/{q}", "body": json.loads(b) if b.strip().startswith("{") else b}, open(f1, "w"), ensure_ascii=False)
        time.sleep(0.35)
    f2 = f"{RAW}/npm_registry/{fn(p)}.json"
    if force or not os.path.exists(f2):
        s, b = get(f"https://registry.npmjs.org/{q}")
        try: d = json.loads(b)
        except Exception: d = {"error": b[:200]}
        if s == 200:
            lt = d.get("dist-tags", {}).get("latest")
            v = d.get("versions", {}).get(lt, {})
            slim = {"name": d.get("name"), "latest": lt, "latest_time": d.get("time", {}).get(lt), "modified": d.get("time", {}).get("modified"),
                    "repository": d.get("repository") or v.get("repository"), "deprecated": v.get("deprecated"), "dist-tags": d.get("dist-tags"), "description": d.get("description")}
        else: slim = {"error": d}
        json.dump({"http": s, "fetched_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "url": f"https://registry.npmjs.org/{q}", "slim": slim}, open(f2, "w"), ensure_ascii=False)
        time.sleep(0.35)
    print(p, flush=True)
