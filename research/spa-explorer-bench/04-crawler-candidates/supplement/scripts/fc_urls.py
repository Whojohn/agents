import json,sys
d=json.load(open(sys.argv[1])); u=[]
for p in d["data"]:
    m=p["metadata"]; u+= [m.get("sourceURL"),m.get("url")]+p.get("links",[])
print("\n".join(x for x in dict.fromkeys(u) if x))
