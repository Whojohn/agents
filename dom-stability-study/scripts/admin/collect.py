import subprocess, json, time, sys, datetime
OUT=sys.argv[1]
queries=["topic:admin-template","topic:admin-dashboard","topic:admin-panel","topic:vue-admin","topic:react-admin","topic:dashboard-templates","admin template in:name,description","admin in:name stars:>5000","element admin in:name,description","antd admin in:name,description","layui admin in:name,description","topic:admin-ui","topic:admin","topic:dashboard stars:>3000","admin dashboard template in:name,description stars:>2000","vue admin in:name stars:>3000","react admin template in:name,description stars:>2000","bootstrap admin template in:name,description stars:>2000","后台管理 in:name,description stars:>2000","topic:admin-theme"]
res={}
t0=time.time()
for i,q in enumerate(queries):
    for page in (1,2):
        r=subprocess.run(["gh","api","-X","GET","search/repositories","-f",f"q={q}","-f","sort=stars","-f","per_page=50","-f",f"page={page}"],capture_output=True,text=True)
        if r.returncode: print("ERR",q,r.stderr[:200]); break
        d=json.loads(r.stdout)
        print(q,page,d["total_count"],len(d["items"]),flush=True)
        for it in d["items"]:
            res[it["full_name"]]=dict(stars=it["stargazers_count"],homepage=it["homepage"],desc=it["description"],lang=it["language"],topics=it["topics"],archived=it["archived"],q=q)
        time.sleep(7)
        if len(d["items"])<50: break
        # pace: count requests
json.dump(res,open(OUT,"w"),ensure_ascii=False,indent=1)
print(len(res), datetime.datetime.utcnow().isoformat())
