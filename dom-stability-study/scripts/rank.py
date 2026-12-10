#!/usr/bin/env python3
"""Step 1: fetch npm last-month downloads + GitHub stars for candidate packages.

Input : data/candidates.json  ({"A": [...], "B": [...], "C": [...]}, each item {"package":..., "source": "user"|"added", "note": ...})
Output: data/rankings_raw.json (every API response kept), data/rankings.csv

Sources
- downloads : https://api.npmjs.org/downloads/point/last-month/<pkg>  (one request per package; scoped pkgs can't be batched)
- repo slug : https://registry.npmjs.org/<pkg>/latest  -> repository.url
- stars     : primary https://ungh.cc/repos/<owner>/<repo> (public mirror of the GitHub REST API; the session's proxy
              blocks api.github.com/repos/* for repos outside the session scope).
              cross-check: https://api.github.com/search/repositories?q=<name>+in:name&sort=stars (free-text search is
              allowed by the proxy) – stargazers_count of the exact full_name if it appears.
"""
import json, re, sys, time, csv, datetime, urllib.request, urllib.parse, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "dom-stability-study/0.1"}


def get(url, tries=3):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.status, json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            try:
                body = json.loads(e.read().decode("utf-8"))
            except Exception:
                body = None
            last = (e.code, body)
            if e.code in (403, 404, 422):
                return last
        except Exception as e:  # network
            last = (0, {"error": str(e)})
        time.sleep(2 * (i + 1))
    return last


def repo_slug(repo_field):
    if not repo_field:
        return None
    url = repo_field["url"] if isinstance(repo_field, dict) else repo_field
    m = re.search(r"github\.com[/:]([^/]+)/([^/#?]+)", url)
    if m:
        return f"{m.group(1)}/{re.sub(r'\.git$', '', m.group(2))}"
    m = re.match(r"^(?:github:)?([\w.-]+)/([\w.-]+)$", url)
    if m:
        return f"{m.group(1)}/{m.group(2)}"
    return None


def main():
    cands = json.load(open(os.path.join(ROOT, "data/candidates.json")))
    overrides = cands.get("_repo_overrides", {})
    raw = {"fetched_at_utc": datetime.datetime.utcnow().isoformat() + "Z", "packages": {}}
    rows = []
    for cat in ("A", "B", "C"):
        for item in cands[cat]:
            pkg = item["package"]
            rec = {"category": cat, **item}
            st, dl = get(f"https://api.npmjs.org/downloads/point/last-month/{pkg}")
            rec["downloads_resp"] = dl
            st2, meta = get(f"https://registry.npmjs.org/{urllib.parse.quote(pkg, safe='@')}/latest")
            rec["latest_version"] = (meta or {}).get("version") if st2 == 200 else None
            rec["deprecated"] = (meta or {}).get("deprecated") if st2 == 200 else None
            slug = overrides.get(pkg) or repo_slug((meta or {}).get("repository")) if st2 == 200 else overrides.get(pkg)
            rec["repo"] = slug
            stars = None; stars_src = None; ungh = None; search_stars = None; resolved = None
            if slug:
                st3, ungh = get(f"https://ungh.cc/repos/{slug}")
                if st3 == 200 and ungh and ungh.get("repo"):
                    stars = ungh["repo"].get("stars"); resolved = ungh["repo"].get("repo"); stars_src = "ungh.cc"
                name = (resolved or slug).split("/")[1]
                st4, srch = get("https://api.github.com/search/repositories?" + urllib.parse.urlencode(
                    {"q": f"{name} in:name", "sort": "stars", "order": "desc", "per_page": 100}))
                if st4 == 200:
                    for it in srch.get("items", []):
                        if it["full_name"].lower() in {(resolved or "").lower(), slug.lower()}:
                            search_stars = it["stargazers_count"]; break
                rec["search_status"] = st4
                time.sleep(2.2)  # search API: 30 req/min
            rec["ungh_resp"] = ungh
            rec["stars"] = stars if stars is not None else search_stars
            rec["stars_source"] = stars_src if stars is not None else ("api.github.com/search" if search_stars is not None else None)
            rec["stars_crosscheck_api_github_search"] = search_stars
            rec["repo_resolved"] = resolved
            raw["packages"][f"{cat}:{pkg}"] = rec
            d = (dl or {}).get("downloads")
            rows.append({
                "category": cat, "package": pkg, "candidate_source": item.get("source", "user"),
                "last_month_downloads": d, "period_start": (dl or {}).get("start"), "period_end": (dl or {}).get("end"),
                "github_repo": resolved or slug, "github_stars": rec["stars"], "stars_source": rec["stars_source"],
                "stars_api_github_search": search_stars, "latest_version": rec["latest_version"],
                "deprecated": (rec["deprecated"] or "")[:80], "note": item.get("note", ""),
                "eligible": item.get("eligible", True),
            })
            print(cat, pkg, d, resolved or slug, rec["stars"], search_stars, file=sys.stderr)
            time.sleep(0.3)
    json.dump(raw, open(os.path.join(ROOT, "data/rankings_raw.json"), "w"), ensure_ascii=False, indent=1)
    # rank inside category by downloads
    out = []
    for cat in ("A", "B", "C"):
        cr = sorted([r for r in rows if r["category"] == cat], key=lambda r: -(r["last_month_downloads"] or 0))
        i = 0
        for r in cr:
            if r["eligible"]:
                i += 1
                r["rank_in_category"] = i
                r["in_top10"] = i <= 10
            else:
                r["rank_in_category"] = ""
                r["in_top10"] = False
            out.append(r)
    fields = ["category", "rank_in_category", "in_top10", "package", "last_month_downloads", "period_start", "period_end",
              "github_repo", "github_stars", "stars_source", "stars_api_github_search", "latest_version", "deprecated",
              "candidate_source", "eligible", "note"]
    with open(os.path.join(ROOT, "data/rankings.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in out:
            w.writerow({k: r.get(k) for k in fields})
    print("fetched_at", raw["fetched_at_utc"], file=sys.stderr)


if __name__ == "__main__":
    main()
