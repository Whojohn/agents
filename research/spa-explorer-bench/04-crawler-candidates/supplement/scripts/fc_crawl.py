import json,sys,time,urllib.request
body=json.loads(sys.argv[1]); out=sys.argv[2]; maxwait=int(sys.argv[3])
def req(m,u,b=None):
    r=urllib.request.Request("http://127.0.0.1:3002"+u,data=json.dumps(b).encode() if b else None,method=m,headers={"Content-Type":"application/json","Authorization":"Bearer x"})
    return json.load(urllib.request.urlopen(r,timeout=60))
t=time.time(); r=req("POST","/v2/crawl",body); print(r); cid=r["id"]
while time.time()-t<maxwait:
    s=req("GET","/v2/crawl/"+cid); print(int(time.time()-t),s["status"],s.get("completed"),s.get("total"),flush=True)
    if s["status"] in("completed","failed","cancelled"): break
    time.sleep(5)
else:
    print("TIMEOUT"); 
    try: req("DELETE","/v2/crawl/"+cid)
    except Exception as e: print(e)
    s=req("GET","/v2/crawl/"+cid)
json.dump(s,open(out,"w"))
print("elapsed",time.time()-t)
