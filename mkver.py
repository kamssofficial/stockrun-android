import sys,os,re,json,hashlib
d=sys.argv[1]; v=int(sys.argv[2]) if len(sys.argv)>2 else int(re.search(r"stockrun-v(\d+)",open(os.path.join(d,'sw.js')).read()).group(1))
F=['index.html','style.css','app.js','config.js','manifest.json','icon-192.png','icon-512.png','icon-maskable.png']
m={'v':v,'files':{f:hashlib.sha256(open(os.path.join(d,f),'rb').read()).hexdigest() for f in F}}
open(os.path.join(d,'version.json'),'w').write(json.dumps(m,indent=1))
print(v)
