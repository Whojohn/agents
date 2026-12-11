#!/usr/bin/env python3
"""Stage 2: GitHub stars. 1) records the 403 of the direct repos endpoint, 2) uses search/repositories (<=10 req/min), 3) falls back to ungh.cc.
Cached per repo in data/raw_api/github/; rerun with --force to refresh."""
import json, os, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from common import *
force = "--force" in sys.argv
def utc(): return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
# 1) the 403 evidence (once)
f403 = f"{RAW}/github/_direct_repos_endpoint_403.json"
if force or not os.path.exists(f403):
    pr = subprocess.run(["gh", "api", "repos/react/react", "-i"], capture_output=True, text=True)
    json.dump({"fetched_at_utc": utc(), "cmd": "gh api repos/react/react -i  (== GET https://api.github.com/repos/react/react)", "stdout": pr.stdout[:1500], "stderr": pr.stderr[:1500]}, open(f403, "w"), indent=1, ensure_ascii=False)
rows = build(); targets = star_targets(rows)
def search(repo):
    name = repo.split("/")[1]
    pr = subprocess.run(["gh", "api", "-X", "GET", "search/repositories", "-f", f"q={name} in:name stars:>100", "-f", "per_page=30",
                         "--jq", "[.items[] | {full_name, stargazers_count}]"], capture_output=True, text=True)
    if pr.returncode != 0: return None, pr.stderr[:300]
    items = json.loads(pr.stdout)
    for it in items:
        if it["full_name"].lower() == repo.lower(): return it, items[:5]
    return None, items[:5]
def ungh(repo):
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://ungh.cc/repos/{repo}", headers={"User-Agent": "research-script"}), timeout=30) as r:
            return json.loads(r.read())
    except Exception as e: return {"error": str(e)}
for repo in sorted(targets):
    f = f"{RAW}/github/{repo.replace('/', '__')}.json"
    if os.path.exists(f) and not force: continue
    hit, info = search(repo); time.sleep(6.2)
    out = {"repo": repo, "fetched_at_utc": utc(), "search_hit": hit, "search_top": info}
    if hit: out.update(stars=hit["stargazers_count"], source="github-search-api", matched_full_name=hit["full_name"])
    else:
        u = ungh(repo); out["ungh"] = u
        r = u.get("repo") if isinstance(u, dict) else None
        if r and "stars" in r: out.update(stars=r["stars"], source="ungh.cc")
        else: out.update(stars="NA", source="NA")
    json.dump(out, open(f, "w"), ensure_ascii=False, indent=1)
    print(repo, out["stars"], out["source"], flush=True)
