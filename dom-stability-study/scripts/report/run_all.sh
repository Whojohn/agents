#!/usr/bin/env bash
# One-command rebuild of the report tables and report.md (no network, no browser; ~3 s).
#   bash scripts/report/run_all.sh            # draft (DRAFT markers allowed)
#   bash scripts/report/run_all.sh --strict   # fail on missing numbers, remaining DRAFT markers or self-check mismatches
# Steps: extract.mjs (per-element re-analysis of raw/*/run*/dom.json.gz + ax.json.gz) -> tables.py (tables + numbers.json)
#        -> selfcheck.py (re-derives 10 fixed, randomly drawn report numbers from raw inputs; a mismatch is shown in the
#           report and makes --strict fail) -> render.py (report_template.md.in -> report.md)
set -euo pipefail
cd "$(dirname "$0")/../.."
node scripts/report/extract.mjs
python3 -I scripts/report/tables.py
python3 -I scripts/report/selfcheck.py || echo 'selfcheck: MISMATCH (see results/report_tables/t9_selfcheck.md)' >&2
python3 -I scripts/report/render.py "$@"
