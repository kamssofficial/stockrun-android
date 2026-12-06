set -u
mkdir -p shots /tmp/upd1 /tmp/upd2
Q=in.kamss.stockrun.qa
rm -rf /tmp/upd1/* /tmp/upd2/*
cp web/* /tmp/upd1/; cp web/* /tmp/upd2/
echo "window.TESTV='v99';" > /tmp/upd2/config.js
python3 mkver.py /tmp/upd2 99
ln -sfn /tmp/upd1 /tmp/upd
(cd /tmp && python3 -m http.server 8088 --bind 0.0.0.0 --directory /tmp/upd > /tmp/srv.log 2>&1 &)
sleep 1
LOG=shots/results.txt; : > $LOG
say(){ echo "$*" | tee -a $LOG; }
shot(){ adb exec-out screencap -p > shots/$1.png; }
ev(){ timeout 30 python3 .github/cdp.py $Q "$1" 2>&1 | tail -1; }
net_off(){ adb shell svc wifi disable; adb shell svc data disable; sleep 2; }
net_on(){ adb shell svc wifi enable; adb shell svc data enable; sleep 4; }
launch(){ adb shell am force-stop $Q; adb shell am start -n $Q/in.kamss.stockrun.MainActivity >/dev/null; }
ROWS="document.querySelectorAll('#main .row').length"
adb install -r StockRun-qa.apk
adb shell pm clear $Q >/dev/null

echo started > shots/started.txt
say "== 1. NO NETWORK, first launch =="
net_off
say "reach host server while offline: $(adb shell 'ping -c1 -W2 10.0.2.2 >/dev/null 2>&1 && echo yes || echo no')"
N0=$(wc -l < /tmp/srv.log)
launch; sleep 7
say "rows shown: $(ev "$ROWS")"
say "app version seen by page: $(ev "String(window.StockRunApp&&StockRunApp.v())")"
shot 1-offline-open
ev "localStorage.setItem('marker','keepme');localStorage.getItem('stockrun_v1')&&localStorage.getItem('stockrun_v1').length" > /tmp/len0
say "saved data length: $(cat /tmp/len0)"
say "requests to update server while offline: $(( $(wc -l < /tmp/srv.log) - N0 ))"

say "== 2. ONLINE, same version =="
net_on
launch; sleep 9
say "rows: $(ev "$ROWS") | TESTV: $(ev "String(window.TESTV)") | marker: $(ev "localStorage.getItem('marker')")"
say "server saw version.json: $(grep -c version.json /tmp/srv.log)"
shot 2-online-no-update

say "== 3. ONLINE, new version 99 published =="
ln -sfn /tmp/upd2 /tmp/upd
launch; sleep 12
say "TESTV after launch (hot swap): $(ev "String(window.TESTV)")"
say "rows: $(ev "$ROWS") | marker: $(ev "localStorage.getItem('marker')") | data length: $(ev "localStorage.getItem('stockrun_v1').length") (was $(cat /tmp/len0))"
say "app version: $(ev "String(StockRunApp.v())")"
shot 3-after-update

say "== 4. NO NETWORK after update =="
net_off
launch; sleep 7
say "TESTV: $(ev "String(window.TESTV)") | rows: $(ev "$ROWS") | marker: $(ev "localStorage.getItem('marker')") | data length: $(ev "localStorage.getItem('stockrun_v1').length")"
shot 4-offline-after-update

say "== 5. tampered update is rejected =="
net_on
echo "window.TESTV='EVIL';" > /tmp/upd2/config.js
python3 - <<'PY'
import json
m=json.load(open('/tmp/upd2/version.json'));m['v']=100;json.dump(m,open('/tmp/upd2/version.json','w'))
PY
launch; sleep 10
say "TESTV (must stay v99): $(ev "String(window.TESTV)") | rows: $(ev "$ROWS")"

say "== 6. signed RELEASE apk, no network =="
net_off
adb install -r StockRun.apk
adb shell am force-stop in.kamss.stockrun
adb shell am start -n in.kamss.stockrun/.MainActivity >/dev/null; sleep 7
shot 6-release-offline
adb shell dumpsys window | grep -E "mCurrentFocus" >> $LOG
pkill -f "http.server 8088" || true
