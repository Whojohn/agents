#!/usr/bin/env python3
"""Deterministic candidate ordering for step 2 site sampling (shared by all site-selection agents).

Usage:
  python3 -I scripts/sample_sites.py --tech <npm-package-name> [--candidates data/candidates/<file>.csv]

Reads the candidate CSV (columns: url,name,source_url,notes), normalizes URLs
(https, lowercase host, drop query/fragment, drop trailing slash), de-duplicates,
sorts lexicographically, then shuffles with random.Random(f"{SEED}|{tech}").

Writes <candidates>.order.csv with columns:
  draw,url,name,source_url,notes,eligible,reject_reason
`draw` is the 1-based position in the shuffled order. Agents walk this order,
fill eligible (yes/no) and reject_reason, and take the first 2 eligible sites.
Re-running never changes the order for the same candidate set.
"""
import argparse
import csv
import random
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

SEED = 20261211


def safe_name(tech: str) -> str:
    return re.sub(r"[^a-z0-9.-]+", "_", tech.lower()).strip("_")


def normalize(url: str) -> str:
    url = url.strip()
    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url
    p = urlsplit(url)
    host = p.netloc.lower()
    path = p.path.rstrip("/")
    return urlunsplit(("https", host, path, "", ""))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--tech", required=True, help="npm package name, used as RNG key")
    ap.add_argument("--candidates", help="default: data/candidates/<safe tech>.csv")
    args = ap.parse_args()

    root = Path(__file__).resolve().parent.parent
    cand_path = Path(args.candidates) if args.candidates else root / "data" / "candidates" / f"{safe_name(args.tech)}.csv"
    if not cand_path.exists():
        print(f"candidate file not found: {cand_path}", file=sys.stderr)
        return 1

    rows = {}
    with cand_path.open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if not (r.get("url") or "").strip():
                continue
            u = normalize(r["url"])
            if u not in rows:  # keep first occurrence
                rows[u] = {"url": u, "name": r.get("name", ""), "source_url": r.get("source_url", ""), "notes": r.get("notes", "")}

    cands = [rows[u] for u in sorted(rows)]
    order = list(range(len(cands)))
    rng = random.Random(f"{SEED}|{args.tech}")
    rng.shuffle(order)

    out_path = cand_path.with_suffix(".order.csv")
    with out_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["draw", "url", "name", "source_url", "notes", "eligible", "reject_reason"])
        for draw, idx in enumerate(order, 1):
            c = cands[idx]
            w.writerow([draw, c["url"], c["name"], c["source_url"], c["notes"], "", ""])
    print(f"tech={args.tech} seed={SEED} pool={len(cands)} -> {out_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
