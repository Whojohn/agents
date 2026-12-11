import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from candidates import CANDS
from decisions import EXCLUDE, NOTES, REPO_OVERRIDE
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
RAW = f"{ROOT}/data/raw_api"
def fn(p): return p.replace("/", "__")
def load(p):
    d = json.load(open(f"{RAW}/npm_downloads/{fn(p)}.json")); r = json.load(open(f"{RAW}/npm_registry/{fn(p)}.json"))
    return d, r
def repo_of(p, slim):
    if p in REPO_OVERRIDE: return REPO_OVERRIDE[p]
    rp = slim.get("repository")
    url = rp.get("url") if isinstance(rp, dict) else rp
    if not url: return None
    m = re.search(r"github\.com[/:]([^/]+)/([^/#]+?)(?:\.git)?(?:#.*)?$", url) or re.search(r"^([\w.-]+)/([\w.-]+)$", url)
    return f"{m.group(1)}/{m.group(2)}" if m else None
def build():
    rows = []
    for cat, p, origin, _ in CANDS:
        d, r = load(p); s = r["slim"]
        body = d["body"] if isinstance(d["body"], dict) else {}
        row = dict(category=cat, package=p, origin=origin, dl=body.get("downloads"), dl_start=body.get("start", "NA"), dl_end=body.get("end", "NA"),
                   repo=None, ver=s.get("latest", "NA"), last_publish=(s.get("latest_time") or "NA")[:10],
                   deprecated=(s.get("deprecated") or "no") if r["http"] == 200 else "NA", fetched=d["fetched_at_utc"], http=r["http"])
        row["repo"] = repo_of(p, s) if r["http"] == 200 else None
        reason = EXCLUDE.get(f"{p}@{cat}") or EXCLUDE.get(p)
        if r["http"] != 200: reason = reason or "package not found on npm registry (404)"
        elif s.get("deprecated") and not reason: reason = "deprecated on npm: " + str(s["deprecated"])[:100]
        row["excl"] = reason
        rows.append(row)
    for cat in "ABC":
        ranked = sorted([x for x in rows if x["category"] == cat and not x["excl"] and x["dl"]], key=lambda x: -x["dl"])
        for i, x in enumerate(ranked, 1):
            x["rank"] = i; x["status"] = "top10" if i <= 10 else "not_top10"
        for x in rows:
            if x["category"] == cat and x["excl"]: x["status"] = "excluded:" + x["excl"]; x["rank"] = ""
    return rows
def star_targets(rows):
    """repos to look up: top10, plus not_top10 with rank<=25, plus a hand list of notable excluded."""
    NOTABLE = {"vite", "react-router", "@tanstack/react-start", "postcss", "shadcn", "radix-ui", "daisyui", "@remix-run/react", "@nextui-org/react", "@mui/joy", "@base-ui-components/react"}
    t = {}
    for x in rows:
        if not x["repo"]: continue
        if x["status"] == "top10" or (x["status"] == "not_top10" and x["rank"] <= 25) or x["package"] in NOTABLE or (x["origin"] == "user"):
            t.setdefault(x["repo"], []).append(x["package"])
    return t
