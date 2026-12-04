#!/bin/bash
# Browsertrix crawler 1.16.0-beta.0 run natively (no docker). env per Dockerfile ENV block.
# unique --collection per run: redis state (os.tmpdir()/dump.rdb) is keyed by collection, a reused name makes the crawl exit at once
# usage: run_browsertrix.sh <outdir> [extra args...]
OUT=$1; shift
mkdir -p $OUT
export GEOMETRY=1360x1020x16 BROWSER_VERSION=158 BROWSER_BIN=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome DETACHED_CHILD_PROC=1 NO_XVFB=1
COLL=bt$(basename $OUT)$(date +%s)
s=$(date +%s)
timeout 1200 node ~/bench/src/browsertrix-crawler/repo/dist/main.js --url "http://127.0.0.1:9530/vue-element-admin/#/dashboard" \
  --headless --profile ~/bench/runs/D/browsertrix/profile.tar.gz --cwd $OUT --collection $COLL "$@" > $OUT/run.log 2>&1
echo "exit=$? secs=$(( $(date +%s)-s ))" | tee $OUT/timing.txt
cat $OUT/collections/$COLL/pages/pages.jsonl $OUT/collections/$COLL/pages/extraPages.jsonl 2>/dev/null | python3 -c "
import json,sys
for l in sys.stdin:
  d=json.loads(l)
  if 'url' in d: print(d['url'])" > $OUT/urls_pages.txt
