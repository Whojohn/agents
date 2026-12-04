#!/bin/bash
# usage: eco.sh owner/repo ... ; prints stars, pushed_at, license, language, archived, description
for r in "$@"; do
  enc=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1],safe=''))" "$r")
  curl -s -m 20 "https://repos.ecosyste.ms/api/v1/hosts/GitHub/repositories/$enc" | python3 -c "
import json,sys
try:
  d=json.load(sys.stdin)
  print('\t'.join(str(x) for x in [d.get('full_name'),d.get('stargazers_count'),(d.get('pushed_at') or '')[:10],d.get('license'),d.get('language'),d.get('archived'),(d.get('description') or '')[:90]]))
except Exception as e: print('$r','ERR',e)
"
done
