#!/usr/bin/env bash
# Usage: score_crawlergo.sh <run-dir>
# Extracts .all_req_list[].url and .req_list[].url from result.json (crawlergo --output-json), sorted unique.
# Also scores req_list alone (score_req_list.json) for reference.
set -eu
d="$1"
jq -r '(.all_req_list // [])[].url, (.req_list // [])[].url' "$d/result.json" | sort -u > "$d/urls.txt"
jq -r '(.req_list // [])[].url' "$d/result.json" | sort -u > "$d/urls_req_list.txt"
python3 -I "$HOME/bench/score.py" "$d/urls.txt" "$HOME/bench/gt.json" > "$d/score.json"
python3 -I "$HOME/bench/score.py" "$d/urls_req_list.txt" "$HOME/bench/gt.json" > "$d/score_req_list.json"
echo "lines=$(wc -l < "$d/urls.txt") hash_urls=$(grep -c '#' "$d/urls.txt" || true) req_list=$(wc -l < "$d/urls_req_list.txt")"
cat "$d/score.json"
