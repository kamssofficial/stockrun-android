const C='stockrun-v32';
const FALLBACK='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#05060b;color:#fff;font:18px -apple-system,sans-serif;padding:40px 24px"><b>Loading...</b><p>No signal. Tap to try again.</p><script>document.body.onclick=function(){location.reload()};setTimeout(function(){location.reload()},4000)</script>';
const SHELL=['./','./index.html','./style.css','./app.js','./config.js','./manifest.json','./icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>fetch(u,{cache:'reload'}).then(r=>{if(r.ok&&r.status===200)return c.put(u,clean(r))}).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const clean=r=>r.redirected?new Response(r.body,{status:r.status,statusText:r.statusText,headers:r.headers}):r;
async function cached(rq){const c=await caches.open(C);return (await c.match(rq.url,{ignoreSearch:true}))||(rq.mode==='navigate'?(await c.match('./index.html',{ignoreSearch:true})):null)}
async function handle(rq){
 const nav=rq.mode==='navigate';
 const c=await cached(rq);
 const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),30000);
 const netP=fetch(rq.url,{cache:'no-cache',signal:ctl.signal}).then(r=>{clearTimeout(t);if(r.ok&&r.status===200){const c1=r.clone(),c2=nav?r.clone():null;caches.open(C).then(k=>{k.put(rq.url,c1);if(c2)k.put('./index.html',c2)}).catch(()=>{})}return r});
 if(c){
  netP.catch(()=>{});
  return Promise.race([netP.then(r=>r.ok?clean(r):c,()=>c),new Promise(res=>setTimeout(()=>res(c),3000))]);
 }
 try{const r=await netP;return clean(r)}catch(e){
  if(nav)return new Response(FALLBACK,{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}});
  return Response.error();
 }}
self.addEventListener('fetch',e=>{const rq=e.request;const u=new URL(rq.url);if(rq.method!=='GET'||u.origin!==location.origin)return;e.respondWith(handle(rq))});
