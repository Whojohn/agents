#!/usr/bin/env bash
# Usage: score_katana.sh <run-dir>
# Extracts .request.endpoint from out.jsonl (one URL per line) -> urls.txt, then scores.
set -eu
d="$1"
jq -r '.request.endpoint // empty' "$d/out.jsonl" > "$d/urls.txt"
python3 -I "$HOME/bench/score.py" "$d/urls.txt" "$HOME/bench/gt.json" > "$d/score.json"
echo "lines=$(wc -l < "$d/urls.txt") hash_urls=$(grep -c '#' "$d/urls.txt" || true)"
cat "$d/score.json"
