#!/usr/bin/env bash
# One-command rebuild of the report tables and report.md (no network, no browser; ~10 s).
#   bash scripts/report/run_all.sh            # draft (DRAFT markers allowed)
#   bash scripts/report/run_all.sh --strict   # fail on missing numbers or remaining DRAFT markers
# Steps: extract.mjs (per-element re-analysis of raw/*/run*/dom.json.gz + ax.json.gz) -> tables.py (tables + numbers.json)
#        -> render.py (report_template.md.in -> report.md)
set -euo pipefail
cd "$(dirname "$0")/../.."
node scripts/report/extract.mjs
python3 -I scripts/report/tables.py
python3 -I scripts/report/render.py "$@"
