#!/bin/bash
# save.sh <tool> <variant> <urls_file>   -> copies urls + score json into repo dir
D=/home/user/agents/research/spa-explorer-bench/04-crawler-candidates/$1
mkdir -p $D
cp "$3" "$D/urls_$2.txt"
python3 ~/bench/score.py "$3" ~/bench/gt.json > "$D/score_$2.json"
python3 -c "import json;d=json.load(open('$D/score_$2.json'));print('$1/$2', d['all'], d['menu_visible'], d['nested'], 'uniq', d['unique_routes_found'], 'missed', d['missed'] if len(d['missed'])<12 else str(len(d['missed']))+' items')"
