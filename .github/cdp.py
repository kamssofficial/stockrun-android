import sys,json,subprocess,urllib.request,time
from websocket import create_connection
pkg=sys.argv[1]; expr=sys.argv[2]
pid=subprocess.check_output(['adb','shell','pidof',pkg]).decode().split()[0]
subprocess.check_call(['adb','forward','tcp:9222','localabstract:webview_devtools_remote_'+pid])
for i in range(20):
    try:
        t=json.load(urllib.request.urlopen('http://127.0.0.1:9222/json'));break
    except Exception: time.sleep(1)
ws=create_connection(t[0]['webSocketDebuggerUrl'])
ws.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':expr,'returnByValue':True,'awaitPromise':True}}))
r=json.loads(ws.recv())
print(json.dumps(r['result']['result'].get('value')))
