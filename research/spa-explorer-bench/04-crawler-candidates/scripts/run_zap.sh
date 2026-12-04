#!/bin/bash
# ZAP 2.17.1 daemon + AJAX Spider (Crawljax/Selenium, chrome-headless) via REST API.
# Login: Replacer rule adds "Set-Cookie: Admin-Token=admin-token" to responses (browser-side cookie).
OUT=$1; MAXMIN=${2:-20}; EXTRA=${3:-}
ZAP=~/bench/src/zap/ZAP_2.17.1/zap.sh
API=http://127.0.0.1:8090/JSON
mkdir -p $OUT/home
$ZAP -daemon -host 127.0.0.1 -port 8090 -dir $OUT/home -config api.disablekey=true \
  -config selenium.chromeDriver=/root/bench/src/chromedriver/chromedriver-linux64/chromedriver \
  -config selenium.chromeBinary=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome \
  -config "selenium.chromeArgs.arg(0).argument=--no-sandbox" \
  -config "selenium.chromeArgs.arg(1).argument=--proxy-bypass-list=<-loopback>" \
  -config ajaxSpider.browserId=chrome-headless $EXTRA > $OUT/zap.log 2>&1 &
ZPID=$!
for i in $(seq 1 120); do curl -s -m 3 $API/core/view/version/ >/dev/null 2>&1 && break; sleep 2; done
curl -s $API/core/view/version/; echo
curl -s "$API/replacer/action/addRule/?description=cookie&enabled=true&matchType=RESP_HEADER&matchRegex=false&matchString=Set-Cookie&replacement=Admin-Token%3Dadmin-token%3B+Path%3D%2F&initiators=" ; echo
START="http://127.0.0.1:9530/vue-element-admin/#/dashboard"
T0=$(date +%s)
curl -s "$API/ajaxSpider/action/scan/?url=$(python3 -c "import urllib.parse;print(urllib.parse.quote('$START',safe=''))")&inScope=&contextName=&subtreeOnly=" ; echo
SELF=no
while true; do
  st=$(curl -s $API/ajaxSpider/view/status/ | python3 -c "import json,sys;print(json.load(sys.stdin)['status'])")
  el=$(( $(date +%s)-T0 ))
  if [ "$st" = "stopped" ]; then SELF=yes; break; fi
  if [ $el -ge $((MAXMIN*60)) ]; then curl -s $API/ajaxSpider/action/stop/ >/dev/null; break; fi
  sleep 10
done
EL=$(( $(date +%s)-T0 ))
echo "status_end=$st self_terminated=$SELF elapsed_s=$EL" | tee $OUT/timing.txt
curl -s $API/ajaxSpider/view/numberOfResults/ | tee -a $OUT/timing.txt; echo
curl -s "$API/ajaxSpider/view/fullResults/" > $OUT/fullResults.json
curl -s "$API/core/view/urls/" > $OUT/core_urls.json
curl -s $API/core/action/shutdown/ >/dev/null; sleep 5; kill $ZPID 2>/dev/null; wait $ZPID 2>/dev/null
