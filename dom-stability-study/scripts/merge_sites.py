#!/usr/bin/env python3
"""Merge data/sites_*.csv into data/sites.csv (one row per unique page).

Duplicate URLs (after normalization: https, lowercase host, no query/fragment, no trailing slash)
are measured once: the first row (file order A1,A2,B1,B2,C1,C2,admin) is kept and the other
site_ids / expected_techs are appended to its notes as `also=<site_id>:<expected_tech>`.
Also writes data/sites_dedup_map.csv (every input row -> measured site_id).
Usage: python3 -I scripts/merge_sites.py
"""
import csv
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parent.parent
ORDER = ["A1", "A2", "B1", "B2", "C1", "C2", "admin"]
COLS = ["site_id", "url", "group", "expected_tech", "role", "source", "sampling",
        "candidate_pool_size", "pre_steps", "notes"]


def norm(url: str) -> str:
    url = url.strip()
    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url
    p = urlsplit(url)
    return urlunsplit(("https", p.netloc.lower(), p.path.rstrip("/"), "", ""))


def main() -> int:
    rows, missing = [], []
    for tag in ORDER:
        f = ROOT / "data" / f"sites_{tag}.csv"
        if not f.exists():
            missing.append(f.name)
            continue
        with f.open(newline="", encoding="utf-8") as fh:
            for r in csv.DictReader(fh):
                r = {k: (r.get(k) or "").strip() for k in COLS}
                r["_file"] = f.name
                rows.append(r)

    kept, by_url, mapping, seen_ids = [], {}, [], set()
    for r in rows:
        if r["site_id"] in seen_ids:
            print(f"duplicate site_id {r['site_id']} in {r['_file']}", file=sys.stderr)
            return 1
        seen_ids.add(r["site_id"])
        key = norm(r["url"])
        if key in by_url:
            k = by_url[key]
            extra = f"also={r['site_id']}:{r['expected_tech']}"
            k["notes"] = (k["notes"] + "; " if k["notes"] else "") + extra
            mapping.append((r["site_id"], r["group"], r["expected_tech"], r["role"], k["site_id"]))
        else:
            by_url[key] = r
            kept.append(r)
            mapping.append((r["site_id"], r["group"], r["expected_tech"], r["role"], r["site_id"]))

    with (ROOT / "data" / "sites.csv").open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=COLS, extrasaction="ignore")
        w.writeheader()
        w.writerows(kept)
    with (ROOT / "data" / "sites_dedup_map.csv").open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["input_site_id", "group", "expected_tech", "role", "measured_site_id"])
        w.writerows(mapping)

    print(f"input rows={len(rows)} unique pages={len(kept)} duplicates={len(rows) - len(kept)}"
          + (f" missing={','.join(missing)}" if missing else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
