# usage: jsonl_urls.py file.jsonl field1,field2[,...]  -> prints one URL per line (list fields flattened)
import json, sys
fields = sys.argv[2].split(",")
for line in open(sys.argv[1]):
    line = line.strip()
    if not line: continue
    d = json.loads(line)
    for f in fields:
        v = d
        for k in f.split("."):
            v = v.get(k) if isinstance(v, dict) else None
        if isinstance(v, list):
            for x in v: print(x)
        elif v: print(v)
