# warcproxy.py:53/203 hard-codes allow_localhost=False with no CLI flag; flip the class attribute then run the stock main()
import warcprox.warcproxy as w, warcprox.main as m
w.WarcProxyHandler.allow_localhost = True
m.main()
