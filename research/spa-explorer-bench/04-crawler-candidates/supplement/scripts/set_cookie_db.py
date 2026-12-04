import rethinkdb as rdb
r=rdb.RethinkDB(); c=r.connect('localhost',28015,db='brozzler')
b=open('/root/bench/runs/D2/cookieprof/prof/Default/Cookies','rb').read()
print(r.table('sites').filter({'job_id':'spa-bench5'}).update({'cookie_db':r.binary(b)}).run(c))
