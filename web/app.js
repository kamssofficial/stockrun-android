(()=>{
const $=s=>document.querySelector(s);
const LS='stockrun_v1';
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v).replace(/,/g,''));return isFinite(n)?n:0};
const r2=n=>Math.round(n*100)/100;
const inr=n=>(n<0?'-':'')+'AED '+Math.abs(r2(n)).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2});
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DAY=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const dparse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const dlabel=s=>{if(s===todayStr())return'Today';const y=new Date();y.setDate(y.getDate()-1);const ys=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');if(s===ys)return'Yesterday';const d=dparse(s);return DAY[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'')};
const tlabel=ts=>{const d=new Date(ts);let h=d.getHours(),m=String(d.getMinutes()).padStart(2,'0');const ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+m+' '+ap};
const dfull=s=>{const d=dparse(s);return DAY[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()};
const COLORS=[['#4a86ff','#2650d8'],['#ee5a8d','#b82360'],['#18b39a','#0c7a69'],['#ee9220','#b25f00'],['#8a6cf5','#5636c8'],['#2a9be6','#1163a8']];
const col=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;const[a,b]=COLORS[h%COLORS.length];return`linear-gradient(145deg,${a},${b})`};
const IC={
stock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.5 12 3 3 8.5v7L12 21l9-5.5z"/><path d="M3.3 8.7 12 14l8.7-5.3M12 14v7"/></svg>',
deliver:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.5h11v9H3zM14 9.5h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
shops:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5 5.5 4h13L20 9.5M4 9.5c0 1.4 1.1 2.5 2.5 2.5S9 10.9 9 9.5c0 1.4 1.1 2.5 2.5 2.5h1c1.4 0 2.5-1.1 2.5-2.5 0 1.4 1.1 2.5 2.5 2.5S20 10.9 20 9.5M5.5 12v8h13v-8M10 20v-4.5h4V20"/></svg>',
hist:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>',
plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'};

/* ---------- data (append-only records, so devices can merge) ---------- */
let db=load();db.shops=db.shops||[];
const STARTER_ITEMS=[['Pepsi','330ml can',240,1.5,60],['Diet Pepsi','330ml can',120,1.5,60],['7Up','330ml can',240,1.5,60],['Coca-Cola','330ml can',240,1.5,60],['Coca-Cola Zero','330ml can',120,1.5,60],['Sprite','330ml can',240,1.5,60],['Fanta Orange','330ml can',240,1.5,52],['Mirinda Orange','330ml can',120,1.5,60],['Mountain Dew','330ml can',120,1.5,60],['Pepsi','500ml bottle',120,1.75,42],['7Up','500ml bottle',120,1.75,42],['Coca-Cola','500ml bottle',120,1.75,42],['Sprite','500ml bottle',120,1.75,42],['Fanta Orange','500ml bottle',120,1.75,42],['Pepsi','1.5L bottle',72,3.5,30],['Coca-Cola','1.5L bottle',72,3.5,31],['Mineral Water','500ml bottle',240,0.5,12]];
function ensureStarter(){let ch=false;const T='2026-12-06T00:00:00.000Z',T2='2026-12-06T10:50:00.000Z';
 STARTER_ITEMS.forEach(([n,s,q,c,sp],i)=>{const id='starter-item-'+(i+1);let it=db.items.find(x=>x.id===id);
  if(!it){it={id,name:n+' '+s,unit:'box',ts:T,u:T,date:'2026-12-06',starter:true,sale:sp};db.items.push(it);ch=true}
  else if(it.starter&&it.sale===undefined){it.sale=sp;ch=true}
});
 ['A','B','C'].forEach((n,i)=>{const id='starter-shop-'+(i+1);if(!db.shops.some(x=>x.id===id)){db.shops.push({id,ts:T,u:T,name:n,phone:'',place:'',note:'',starter:true});ch=true}});
 if(ch){db.dirty=true;localStorage.setItem(LS,JSON.stringify(db))}}
function migrateBox(){if(db.unitBox)return;const ids=new Set();db.items.forEach(i=>{if(i.starter&&i.unit==='pcs'){i.unit='box';i.u=new Date().toISOString();ids.add(i.id)}});db.deliveries.forEach(d=>d.lines.forEach(l=>{if(ids.has(l.itemId)&&l.unit==='pcs')l.unit='box'}));db.unitBox=1;db.dirty=true;localStorage.setItem(LS,JSON.stringify(db))}
function migrateZero(){if(db.zeroed)return;const t=new Date().toISOString();
 db.moves=db.moves.filter(m=>!(m.type==='purchase'&&/^starter-move-/.test(m.id)));
 db.items.forEach(i=>{const q=qtyOf(i.id);if(Math.abs(q)>1e-9)db.moves.push({id:uid(),ts:t,date:todayStr(),type:'adjust',itemId:i.id,name:i.name,qty:-q,note:'reset to zero'})});
 db.zeroed=1;db.dirty=true;localStorage.setItem(LS,JSON.stringify(db))}
const safe=f=>{try{f()}catch(e){console.error('migration',e)}};safe(ensureStarter);safe(migrateBox);
function load(){try{const d=JSON.parse(localStorage.getItem(LS));if(d&&d.items){for(const k of['items','shops','moves','deliveries','payments','voids'])d[k]=(Array.isArray(d[k])?d[k]:[]).filter(x=>x&&typeof x==='object');d.deliveries.forEach(x=>{if(!Array.isArray(x.lines))x.lines=[];x.shop=x.shop||'Shop';x.date=x.date||'2026-01-01';x.ts=x.ts||'2026-01-01T00:00:00.000Z';x.lines=x.lines.filter(l=>l&&typeof l==='object')});[...d.moves,...d.payments,...d.items].forEach(x=>{x.date=x.date||'2026-01-01';x.ts=x.ts||'2026-01-01T00:00:00.000Z'});d.items.forEach(x=>{x.name=x.name||'Item';x.unit=x.unit||'box'});return d}}catch(e){}return{items:[],shops:[],moves:[],deliveries:[],payments:[],voids:[],rev:0,dirty:false}}
function persist(){db.dirty=true;localStorage.setItem(LS,JSON.stringify(db));Sync.kick()}
const qtyOf=id=>db.moves.reduce((s,m)=>m.itemId===id?s+m.qty:s,0);
const lastSale=(id,shop)=>{for(let i=db.deliveries.length-1;i>=0;i--){const d=db.deliveries[i];if(isVoid(d.id))continue;const l=d.lines.find(x=>x.itemId===id&&(!shop||d.shop.toLowerCase()===shop.toLowerCase()));if(l)return l.price}return 0};
const isVoid=id=>db.voids.some(v=>v.deliveryId===id);
const paidOf=id=>r2(db.payments.filter(p=>p.deliveryId===id).reduce((s,p)=>s+p.amount,0));
const totalOf=d=>r2(d.lines.reduce((s,l)=>s+l.qty*l.price,0));
const now=()=>new Date().toISOString();
const shopOf=d=>{const s=db.shops.find(x=>x.id===d.shopId);return s?s.name:d.shop};
const iname=(id,f)=>{const i=db.items.find(x=>x.id===id);return i?i.name:f};
const liveItems=()=>db.items.filter(i=>!i.gone);const liveShops=()=>db.shops.filter(s=>!s.gone);
const shopDue=id=>r2(db.deliveries.filter(d=>d.shopId===id&&!isVoid(d.id)).reduce((s,d)=>s+totalOf(d)-paidOf(d.id),0));
const lastDel=sid=>db.deliveries.filter(d=>d.shopId===sid&&!isVoid(d.id)).sort((a,b)=>(b.date+b.ts)<(a.date+a.ts)?-1:1)[0];
const lastBox=sid=>{const d=lastDel(sid);if(!d)return'';return`<div class="day">Last delivery · ${dlabel(d.date)}</div><div class="form glass" style="padding:4px 16px">${d.lines.map(l=>`<div class="kv"><span>${esc(iname(l.itemId,l.name))}</span><b>${r2(l.qty)}</b></div>`).join('')}</div>`};
function addShop(name,phone,place,note){const s={id:uid(),ts:now(),u:now(),name:name.trim(),phone:phone.trim(),place:place.trim(),note:note.trim()};db.shops.push(s);persist();return s}
function editShop(id,f){const s=db.shops.find(x=>x.id===id);Object.assign(s,f,{u:now()});persist()}
function editItem(id,f){const s=db.items.find(x=>x.id===id);Object.assign(s,f,{u:now()});persist()}
function addItem(name,unit,qty,sale,date){const it={id:uid(),name:name.trim(),unit:'box',ts:now(),u:now(),date,sale:sale||0};db.items.push(it);if(qty>0)db.moves.push({id:uid(),ts:now(),date,type:'purchase',itemId:it.id,name:it.name,qty});persist();return it}
function purchase(id,qty,date){const it=db.items.find(i=>i.id===id);db.moves.push({id:uid(),ts:now(),date,type:'purchase',itemId:id,name:it.name,qty});persist()}
function adjust(id,newQty,date,note){const it=db.items.find(i=>i.id===id);const d=newQty-qtyOf(id);if(!d)return;db.moves.push({id:uid(),ts:now(),date,type:'adjust',itemId:id,name:it.name,qty:d,note:note||''});persist()}
function makeDelivery(shopId,date,lines,collected,note){const shop=db.shops.find(x=>x.id===shopId).name;const d={id:uid(),ts:now(),date,shopId,shop,note:note||'',lines:lines.map(l=>({itemId:l.itemId,name:l.name,unit:l.unit,qty:l.qty,price:l.price}))};db.deliveries.push(d);
 for(const l of d.lines)db.moves.push({id:uid(),ts:d.ts,date,type:'delivery',itemId:l.itemId,name:l.name,qty:-l.qty,ref:d.id,shop:d.shop});
 if(collected>0)db.payments.push({id:uid(),ts:d.ts,date,deliveryId:d.id,shop:d.shop,amount:collected});persist();return d}
function pay(did,amount,date){const d=db.deliveries.find(x=>x.id===did);db.payments.push({id:uid(),ts:now(),date,deliveryId:did,shop:d.shop,amount});persist()}
function voidDelivery(did){const d=db.deliveries.find(x=>x.id===did);const ts=now(),date=todayStr();db.voids.push({id:uid(),ts,date,deliveryId:did});for(const l of d.lines)db.moves.push({id:uid(),ts,date,type:'void',itemId:l.itemId,name:l.name,qty:l.qty,ref:did,shop:d.shop});persist()}

function migrateTen(){if(db.ten)return;const t=new Date().toISOString();
 db.items.forEach(i=>{if(i.gone)return;const q=qtyOf(i.id);if(Math.abs(q-10)>1e-9)db.moves.push({id:uid(),ts:t,date:todayStr(),type:'adjust',itemId:i.id,name:i.name,qty:10-q,note:'set to 10'})});
 db.ten=1;db.dirty=true;localStorage.setItem(LS,JSON.stringify(db))}
const CASEP=[60,60,60,60,60,60,52,60,60,42,42,42,42,42,30,31,12];
function migrateCase(){if(db.casePrice)return;const t=new Date().toISOString();CASEP.forEach((pr,k)=>{const it=db.items.find(x=>x.id==='starter-item-'+(k+1));if(it&&!it.gone){it.sale=pr;it.u=t}});db.casePrice=1;db.dirty=true;localStorage.setItem(LS,JSON.stringify(db))}
function migrateNoBuy(){if(db.noBuy)return;db.items.forEach(i=>{delete i.cost});db.moves.forEach(m=>{delete m.cost});db.deliveries.forEach(d=>d.lines.forEach(l=>{delete l.cost}));db.noBuy=1;db.dirty=true;localStorage.setItem(LS,JSON.stringify(db))}
function migrateBoxOnly(){if(db.boxOnly)return;db.items.forEach(i=>{if(i.unit!=='box'){i.unit='box';i.u=new Date().toISOString()}});db.deliveries.forEach(d=>d.lines.forEach(l=>{l.unit='box'}));db.boxOnly=1;db.dirty=true;localStorage.setItem(LS,JSON.stringify(db))}
safe(migrateZero);safe(migrateTen);safe(migrateBoxOnly);safe(migrateNoBuy);safe(migrateCase);
/* ---------- sync (optional, Supabase RPC, last-write merged by id) ---------- */
const Sync={on:false,state:'local',busy:false,t:null,
 init(){const c=window.SR_CFG||{};this.on=!!(c.url&&c.key&&c.space);this.state=this.on?'wait':'local';if(this.on){this.pull().then(()=>{render()})}},
 kick(){if(!this.on)return;clearTimeout(this.t);this.t=setTimeout(()=>this.push(),600)},
 async rpc(fn,body){const c=window.SR_CFG;const r=await fetch(c.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:c.key,Authorization:'Bearer '+c.key,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error(fn+' '+r.status);return r.json()},
 merge(a,b){const out={...a};for(const k of['items','shops','moves','deliveries','payments','voids']){const m=new Map();for(const x of a[k]||[])m.set(x.id,x);for(const x of b[k]||[]){const o=m.get(x.id);if(!o||(x.u&&(!o.u||x.u>o.u)))m.set(x.id,x)}out[k]=[...m.values()].sort((p,q)=>(p.ts||'')<(q.ts||'')?-1:1)}return out},
 async pull(){try{const r=await this.rpc('sr_get',{k:window.SR_CFG.space});if(r&&r.doc){const rem=r.doc;const m=this.merge(db,rem);m.rev=r.rev;m.dirty=db.dirty||JSON.stringify(m.moves.length+m.deliveries.length+m.payments.length+m.items.length+m.voids.length+m.shops.length)!==JSON.stringify((rem.moves||[]).length+(rem.deliveries||[]).length+(rem.payments||[]).length+(rem.items||[]).length+(rem.voids||[]).length+(rem.shops||[]).length);db=m;localStorage.setItem(LS,JSON.stringify(db))}else{db.rev=0}this.state='ok';if(db.dirty)await this.push()}catch(e){this.state='off'}paintSync()},
 async push(){if(!this.on||this.busy)return;this.busy=true;try{const{dirty,rev,...doc}=db;const r=await this.rpc('sr_put',{k:window.SR_CFG.space,d:doc,expected:db.rev});if(r&&r.ok){db.rev=r.rev;db.dirty=false;localStorage.setItem(LS,JSON.stringify(db));this.state='ok'}else{this.busy=false;await this.pull();return}}catch(e){this.state='off'}this.busy=false;paintSync()}};
function paintSync(){const e=document.querySelector('.syn');if(!e)return;const s=Sync.state;e.className='syn'+(s==='off'?' off':'');e.innerHTML='<i></i>'+(s==='ok'?'Saved to cloud':s==='off'?'Offline, saved on phone':s==='local'?'Saved on this phone':'Syncing…')}
addEventListener('online',()=>Sync.on&&Sync.push());

/* ---------- ui helpers ---------- */
let tab='stock';
const toast=(m)=>{const t=$('#toast');t.textContent=m;t.classList.add('in');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('in'),2200)};
let sheetEl=null;
function openSheet(html,mount){closeSheet(true);const L=$('#layer');L.innerHTML='<div class="ov"></div><div class="sheet glass"><div class="grab"></div>'+html+'</div>';sheetEl=L;const ov=L.querySelector('.ov'),sh=L.querySelector('.sheet');requestAnimationFrame(()=>requestAnimationFrame(()=>{ov.classList.add('in');sh.classList.add('in')}));ov.onclick=()=>closeSheet();mount&&mount(sh);return sh}
function closeSheet(now){const L=$('#layer');if(!L.firstChild)return;if(now){L.innerHTML='';return}const ov=L.querySelector('.ov'),sh=L.querySelector('.sheet');ov&&ov.classList.remove('in');sh&&sh.classList.remove('in');setTimeout(()=>{if(!L.querySelector('.sheet.in'))L.innerHTML=''},330)}
const field=(id,label,type,ph,val,unit)=>`<div class="fld"><label for="${id}">${label}</label><input id="${id}" type="${type==='n'?'text':type}" ${type==='n'?'inputmode="decimal"':''} placeholder="${ph||''}" value="${esc(val??'')}" autocomplete="off">${unit?`<span class="u">${unit}</span>`:''}</div>`;
const emptyBox=(ic,t,s)=>`<div class="empty glass"><div class="ic">${IC[ic]}</div><b>${t}</b>${s}</div>`;

/* ---------- tabs ---------- */
function paintTabs(){$('#tabs').innerHTML=[['stock','Stock'],['deliver','Deliver'],['shops','Shops'],['hist','History']].map(([k,l])=>`<button data-t="${k}" class="${tab===k?'on':''}">${IC[k]}<span>${l}</span></button>`).join('');$('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;$('#main').scrollTop=0;render()}}
function render(){paintTabs();({stock:vStock,deliver:vDeliver,shops:vShops,hist:vHist})[tab]();paintSync()}

/* ---------- STOCK ---------- */
function vStock(){
 const items=liveItems().sort((a,b)=>a.name.localeCompare(b.name));
 const rows=items.map(i=>{const q=qtyOf(i.id),low=q<=0;return`<div class="row" data-id="${i.id}"><div class="av" style="background:${col(i.name)}">${esc(i.name[0].toUpperCase())}</div><div class="m"><div class="t">${esc(i.name)}</div><div class="s">${i.sale>0?inr(i.sale)+'':'No price yet'}</div></div><div class="r"><b>${r2(q)} <span style="font-weight:600;color:var(--ink2);font-size:13px">${esc(i.unit)}</span></b></div></div>`}).join('');
 $('#main').innerHTML=`<div class="hd"><div><small class="syn"></small><h1>Stock</h1></div><button class="roundbtn" id="addit" aria-label="Add item">${IC.plus}</button></div>
 
 ${items.length?`<div class="list glass">${rows}</div>`:emptyBox('stock','No stock yet','Tap + to add an item.')}`;
 $('#addit').onclick=addItemSheet;$('#main').querySelectorAll('.row').forEach(r=>r.onclick=()=>itemSheet(r.dataset.id))}
function addItemSheet(){
 const sh=openSheet(`<h2>New item</h2><div class="form glass">${field('n','Name','text','e.g. Mazza 600ml')}${field('q','How many','n','0','','')}${field('c','Selling price','n','0','','AED')}</div><div class="gap"></div><button class="btn dis" id="ok">Add</button>`,sh=>{
  const chk=()=>sh.querySelector('#ok').classList.toggle('dis',!sh.querySelector('#n').value.trim());sh.querySelector('#n').oninput=chk;
  sh.querySelector('#ok').onclick=()=>{const n=sh.querySelector('#n').value.trim();if(!n)return;if(liveItems().some(i=>i.name.toLowerCase()===n.toLowerCase()))return toast('That item already exists');const q=num(sh.querySelector('#q').value),c=num(sh.querySelector('#c').value);addItem(n,'box',q,c,todayStr());closeSheet();toast('Item added');render()}})}
function itemSheet(id){
 const it=db.items.find(i=>i.id===id),q=qtyOf(id);
 openSheet(`<h2>${esc(it.name)}</h2><div class="sub" style="font-size:20px;color:var(--ink);font-weight:700">${r2(q)} ${esc(it.unit)} left</div>
 <div class="form glass">${field('q','Add stock','n','0','', esc(it.unit))}</div><div class="gap"></div>
 <button class="btn dis" id="ok">Add stock</button><div class="gap"></div><button class="btn ghost" id="fix">Correct the count</button><div class="gap"></div><button class="btn ghost" id="edi">Edit item</button>`,sh=>{
  const chk=()=>sh.querySelector('#ok').classList.toggle('dis',!(num(sh.querySelector('#q').value)>0));sh.querySelector('#q').oninput=chk;
  sh.querySelector('#ok').onclick=()=>{const qq=num(sh.querySelector('#q').value);if(qq<=0)return;purchase(id,qq,todayStr());closeSheet();toast('Stock added');render()};
  sh.querySelector('#fix').onclick=()=>fixSheet(id);sh.querySelector('#edi').onclick=()=>editItemSheet(id)})}
function fixSheet(id){
 const it=db.items.find(i=>i.id===id);
 openSheet(`<h2>Fix the count</h2><div class="form glass">${field('q','Count now','n','0',r2(qtyOf(id)),esc(it.unit))}</div><div class="gap"></div><button class="btn" id="ok">Save count</button>`,sh=>{
  sh.querySelector('#ok').onclick=()=>{const v=num(sh.querySelector('#q').value);if(v<0)return toast('Count cannot be below 0');adjust(id,v,todayStr(),'');closeSheet();toast('Count fixed');render()}})}

function editItemSheet(id){
 const it=db.items.find(i=>i.id===id);
 openSheet(`<h2>Edit item</h2><div class="form glass">${field('n','Name','text','Item name',it.name)}${field('sp','Selling price','n','optional',it.sale||'','AED')}</div><div class="gap"></div><button class="btn" id="ok">Save</button><div class="gap"></div><button class="btn ghost" id="rm" style="color:var(--red)">Remove item</button>`,sh=>{
  sh.querySelector('#ok').onclick=()=>{const n=sh.querySelector('#n').value.trim();if(!n)return toast('Enter a name');if(liveItems().some(i=>i.id!==id&&i.name.toLowerCase()===n.toLowerCase()))return toast('Another item has that name');editItem(id,{name:n,unit:'box',sale:num(sh.querySelector('#sp').value)});closeSheet();toast('Item saved');render()};
  const rm=sh.querySelector('#rm');rm.onclick=()=>{rm.textContent='Tap again to remove (history is kept)';rm.onclick=()=>{editItem(id,{gone:true});draft.lines=draft.lines.filter(l=>l.itemId!==id);closeSheet();toast('Item removed');render()}}})}

/* ---------- SHOPS ---------- */
function vShops(){
 const shops=liveShops().sort((a,b)=>a.name.localeCompare(b.name));let due=0;
 const rows=shops.map(s=>{const dd=shopDue(s.id),n=db.deliveries.filter(d=>d.shopId===s.id&&!isVoid(d.id)).length;due+=dd;return`<div class="row" data-id="${s.id}"><div class="av" style="background:${col(s.name)}">${esc(s.name[0].toUpperCase())}</div><div class="m"><div class="t">${esc(s.name)}</div></div><div class="r">${dd>0?`<b style="color:var(--red)">${inr(dd)}</b><span class="pill r">Due</span>`:''}</div></div>`}).join('');
 $('#main').innerHTML=`<div class="hd"><div><small class="syn"></small><h1>Shops</h1></div><button class="roundbtn" id="adds" aria-label="Add shop">${IC.plus}</button></div>
 ${due>0?`<div class="sum glass"><div class="sm"><label>Total due from shops</label><b style="color:var(--red)">${inr(due)}</b></div></div>`:''}
 ${shops.length?`<div class="list glass">${rows}</div>`:emptyBox('shops','No shops yet','Tap + to add the shops you deliver to.')}`;
 $('#adds').onclick=()=>shopForm();$('#main').querySelectorAll('.row').forEach(r=>r.onclick=()=>shopSheet(r.dataset.id))}
function shopForm(id,after){
 const s=id?db.shops.find(x=>x.id===id):{name:'',phone:'',place:'',note:''};
 openSheet(`<h2>${id?'Edit shop':'New shop'}</h2><div class="form glass">${field('n','Shop name','text','e.g. Anwar Stores',s.name)}</div><div class="gap"></div><button class="btn ${s.name?'':'dis'}" id="ok">${id?'Save':'Add shop'}</button>${id?`<div class="gap"></div><button class="btn ghost" id="rm" style="color:var(--red)">Remove shop</button>`:''}`,sh=>{
  const nv=()=>sh.querySelector('#n').value.trim();sh.querySelector('#n').oninput=()=>sh.querySelector('#ok').classList.toggle('dis',!nv());
  sh.querySelector('#ok').onclick=()=>{const n=nv();if(!n)return;if(liveShops().some(x=>x.id!==id&&x.name.toLowerCase()===n.toLowerCase()))return toast('That shop is already in the list');const f={name:n,phone:s.phone||'',place:s.place||'',note:s.note||''};let sid=id;if(id)editShop(id,f);else sid=addShop(f.name,f.phone,f.place,f.note).id;closeSheet();toast(id?'Shop saved':'Shop added');render();after&&after(sid)};
  const rm=sh.querySelector('#rm');if(rm)rm.onclick=()=>{rm.textContent='Tap again to remove (history is kept)';rm.onclick=()=>{editShop(id,{gone:true});if(draft.shopId===id)draft.shopId='';closeSheet();toast('Shop removed');render()}}})}
function shopSheet(id){
 const s=db.shops.find(x=>x.id===id),ds=db.deliveries.filter(d=>d.shopId===id&&!isVoid(d.id)).sort((a,b)=>(b.date+b.ts)<(a.date+a.ts)?-1:1);
 const sales=r2(ds.reduce((x,d)=>x+totalOf(d),0)),due=shopDue(id);
 const rows=ds.slice(0,8).map(d=>`<div class="row" data-d="${d.id}"><div class="m"><div class="t">${dlabel(d.date)}</div><div class="s">${esc(d.lines.map(l=>l.qty+' '+iname(l.itemId,l.name)).join(', '))}</div></div><div class="r"><b>${inr(totalOf(d))}</b>${totalOf(d)-paidOf(d.id)>0?`<span class="pill r">Due ${inr(totalOf(d)-paidOf(d.id))}</span>`:'<span class="pill g">Paid</span>'}</div></div>`).join('');
 openSheet(`<h2>${esc(s.name)}</h2><div class="form glass" style="padding:4px 16px"><div class="kv"><span>Still due</span><b style="color:${due>0?'var(--red)':'var(--green)'}">${inr(due)}</b></div></div><div class="gap"></div>
 ${lastBox(id)}<div class="gap"></div><button class="btn" id="dl">New delivery here</button><div class="gap"></div><button class="btn ghost" id="ed">Edit shop</button>
 ${ds.length?`<div class="day" style="margin-top:20px">Deliveries</div><div class="list glass">${rows}</div>`:''}`,sh=>{
  sh.querySelector('#dl').onclick=()=>{draft.shopId=id;closeSheet();tab='deliver';render()};
  sh.querySelector('#ed').onclick=()=>shopForm(id);
  sh.querySelectorAll('[data-d]').forEach(r=>r.onclick=()=>deliverySheet(r.dataset.d))})}

/* ---------- DELIVER ---------- */
let draft={shopId:'',date:todayStr(),lines:[],paid:''};
const dTotal=()=>r2(draft.lines.reduce((s,l)=>s+l.qty*l.price,0));
function vDeliver(){
 const shp=db.shops.find(s=>s.id===draft.shopId&&!s.gone);
 const lines=draft.lines.map((l,i)=>{const have=qtyOf(l.itemId);return`<div class="line glass"><div class="top"><div><div class="nm">${esc(l.name)}</div><div class="st" id="ls${i}"></div></div><button class="x" data-rm="${i}" aria-label="Remove item"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="bot"><div class="step"><button data-m="${i}">−</button><input inputmode="decimal" data-q="${i}" value="${l.qty}"><button data-p="${i}">+</button></div><div class="pr"><span style="font-size:13px">AED</span><input inputmode="decimal" data-pr="${i}" value="${l.price||''}" placeholder="price"></div><div class="tot" id="lt${i}">${inr(l.qty*l.price)}</div></div></div>`}).join('');
 $('#main').innerHTML=`<div class="hd"><div><small class="syn"></small><h1>Delivery</h1></div></div>
 <div class="form glass"><div class="fld" id="shop" style="cursor:pointer"><label>Shop</label><span style="flex:1;text-align:right;font-size:17px;font-weight:600;color:${shp?'#fff':'#aab0c8'}">${shp?esc(shp.name):'Choose a shop'}</span><span class="u">›</span></div>${field('dd','Date','date','',draft.date)}</div>
 ${shp?lastBox(shp.id):''}<div class="day">Items</div>${lines}
 <button class="btn ghost" id="addl" style="margin-bottom:16px">+ Add item</button>
 <div class="tots glass"><div class="r big"><span>Total</span><b id="tt">${inr(dTotal())}</b></div><div class="r"><span>Received</span><input inputmode="decimal" id="paid" placeholder="0" value="${esc(draft.paid)}"></div><div class="chips" style="margin:6px 0 2px;justify-content:flex-end"><button class="chip" id="full">Full amount</button><button class="chip" id="none">Nothing yet</button></div><div class="r"><span>Still due</span><b id="due" style="color:var(--red)"></b></div></div>
 <button class="btn dis" id="save">Save delivery</button>`;
 const m=$('#main'),dueUpd=()=>{const t=dTotal(),p=Math.min(num(draft.paid),t),due=r2(t-num(draft.paid));$('#tt').textContent=inr(t);const e=$('#due');e.textContent=due<-.001?'More than the total':inr(due);e.style.color=due>0.001||due<-.001?'var(--red)':'var(--green)';draft.lines.forEach((l,i)=>{const x=$('#lt'+i);if(x)x.textContent=inr(l.qty*l.price);const y=$('#ls'+i);if(y){const lf=r2(qtyOf(l.itemId)-l.qty);y.innerHTML=lf<0?'<b style="color:var(--red)">not enough</b> ('+r2(qtyOf(l.itemId))+' in stock)':lf+' left'}});const ok=shp&&draft.lines.length&&draft.lines.every(l=>l.qty>0&&l.price>0&&l.qty<=qtyOf(l.itemId))&&num(draft.paid)<=t+.001&&num(draft.paid)>=0;$('#save').classList.toggle('dis',!ok)};
 $('#shop').onclick=pickShop;
 $('#dd').onchange=e=>draft.date=e.target.value||todayStr();
 $('#paid').oninput=e=>{draft.paid=e.target.value;dueUpd()};
 $('#full').onclick=()=>{draft.paid=String(dTotal());$('#paid').value=draft.paid;dueUpd()};$('#none').onclick=()=>{draft.paid='';$('#paid').value='';dueUpd()};
 m.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{draft.lines.splice(+b.dataset.rm,1);render()});
 const bump=(i,d)=>{const l=draft.lines[i];l.qty=Math.max(1,l.qty+d);m.querySelector('[data-q="'+i+'"]').value=l.qty;dueUpd()};
 m.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>bump(+b.dataset.m,-1));
 m.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>bump(+b.dataset.p,1));
 m.querySelectorAll('[data-q]').forEach(b=>b.oninput=()=>{draft.lines[+b.dataset.q].qty=Math.max(0,num(b.value));dueUpd()});
 m.querySelectorAll('[data-pr]').forEach(b=>b.oninput=()=>{const l=draft.lines[+b.dataset.pr];l.price=num(b.value);l._edited=true;dueUpd()});
 $('#addl').onclick=pickItem;$('#save').onclick=saveDelivery;dueUpd()}
function pickShop(){
 const shops=liveShops().sort((a,b)=>a.name.localeCompare(b.name));
 const setS=id=>{draft.shopId=id;draft.lines.forEach(l=>{if(!l._edited){const p=lastSale(l.itemId,shopOf({shopId:id}));if(p)l.price=p}})};
 const rows=shops.map(s=>`<div class="row" data-id="${s.id}"><div class="av" style="background:${col(s.name)}">${esc(s.name[0].toUpperCase())}</div><div class="m"><div class="t">${esc(s.name)}</div><div class="s">${esc(s.place||'')}</div></div></div>`).join('');
 openSheet(`<h2>Which shop?</h2>${rows?`<div class="list glass">${rows}</div><div class="gap"></div>`:''}<button class="btn ghost" id="nw">+ New shop</button>`,sh=>{
  sh.querySelectorAll('.row').forEach(r=>r.onclick=()=>{setS(r.dataset.id);closeSheet();render()});
  sh.querySelector('#nw').onclick=()=>shopForm(null,sid=>{setS(sid);render()})})}
function pickItem(){
 const items=liveItems().filter(i=>!draft.lines.some(l=>l.itemId===i.id)).sort((a,b)=>a.name.localeCompare(b.name));
 const sel=new Map();
 const CK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
 const rows=items.map(i=>{const q=qtyOf(i.id);return`<div class="row pk" data-id="${i.id}"><span class="cb">${CK}</span><div class="m"><div class="t">${esc(i.name)}</div><div class="s">${q<=0?'Out of stock':r2(q)+' left'}</div></div><div class="step pq" data-st="${i.id}"><button data-mm>−</button><input inputmode="decimal" data-qi value="1"><button data-pp>+</button></div></div>`}).join('');
 openSheet(`<h2>Pick items</h2>${rows?`<div class="list glass">${rows}</div>`:emptyBox('stock','Nothing to add','Add items in the Stock tab first.')}<div class="pkbar"><button class="btn dis" id="pkok">Select items</button></div>`,sh=>{
  const ok=sh.querySelector('#pkok');
  const upd=()=>{ok.textContent=sel.size?'Add '+sel.size+(sel.size===1?' item':' items'):'Select items';ok.classList.toggle('dis',!sel.size||[...sel.values()].some(v=>!(v>0)))};
  sh.querySelectorAll('.row.pk').forEach(r=>{const id=r.dataset.id,inp=r.querySelector('[data-qi]'),mx=qtyOf(id);
   const sl=r.querySelector('.s');const left=()=>{const v=sel.get(id);sl.textContent=r2(mx-(sel.has(id)?(v||0):0))+' left'};const setq=v=>{v=Math.max(0,Math.min(mx,v));sel.set(id,v);inp.value=v;left();upd()};
   r.onclick=e=>{if(e.target.closest('.pq'))return;if(mx<=0)return toast('Out of stock');if(sel.has(id)){sel.delete(id);r.classList.remove('on')}else{sel.set(id,1);inp.value=1;r.classList.add('on')}left();upd()};
   r.querySelector('[data-mm]').onclick=()=>setq(Math.max(1,(sel.get(id)||1)-1));
   r.querySelector('[data-pp]').onclick=()=>{if((sel.get(id)||1)>=mx)toast('Only '+r2(mx)+' left');setq((sel.get(id)||1)+1)};
   inp.oninput=()=>{const v=num(inp.value);sel.set(id,Math.min(mx,v));left();upd()};inp.onblur=()=>{inp.value=sel.get(id)||''}});
  ok.onclick=()=>{if(ok.classList.contains('dis'))return;const sp=shopOf({shopId:draft.shopId});items.filter(i=>sel.has(i.id)).forEach(it=>draft.lines.push({itemId:it.id,name:it.name,unit:it.unit,qty:sel.get(it.id),price:lastSale(it.id,sp)||lastSale(it.id)||it.sale||0}));closeSheet();render()}})}
function saveDelivery(){
 const t=dTotal(),p=num(draft.paid);if($('#save').classList.contains('dis'))return;
 const d=makeDelivery(draft.shopId,draft.date,draft.lines,p,'');
 draft={shopId:'',date:todayStr(),lines:[],paid:''};
 toast('Saved · '+inr(t)+(t-p>0?' · due '+inr(t-p):''));tab='deliver';render()}

/* ---------- HISTORY ---------- */
let hq='',hf='all';
function vHist(){
 const out=db.deliveries.filter(d=>!isVoid(d.id)).reduce((s,d)=>s+(totalOf(d)-paidOf(d.id)),0);
 const sales=db.deliveries.filter(d=>!isVoid(d.id)).reduce((s,d)=>s+totalOf(d),0);
 $('#main').innerHTML=`<div class="hd"><div><small class="syn"></small><h1>History</h1></div></div>
 <div class="sum glass"><div class="sm"><label>Total due from all shops</label><b style="color:${out>0?'var(--red)':'var(--green)'}">${inr(out)}</b></div></div>
 <div id="hl"></div><button class="btn ghost" id="bk" style="margin:18px 0 8px">Move data to another phone</button>`;$('#bk').onclick=backupSheet;list()}
function backupSheet(){
 const nd=db.deliveries.length,ns=db.shops.filter(s=>!s.gone).length;
 openSheet(`<h2>Move my data</h2><div class="sub">This phone has ${nd} deliveries and ${ns} shops. Copy it, send it to yourself, paste it in the other app.</div>
 <button class="btn" id="cp">Copy my data</button>
 <div class="form glass" style="padding:12px 16px;margin-top:14px"><textarea id="pst" placeholder="Paste data here" style="width:100%;height:90px;border:0;background:transparent;font:inherit;font-size:16px;color:inherit;outline:0"></textarea></div>
 <button class="btn ghost" id="rs" style="margin-top:12px">Restore from pasted data</button>`,sh=>{
  const pst=sh.querySelector('#pst');
  sh.querySelector('#cp').onclick=()=>{const s='SRDATA1:'+btoa(unescape(encodeURIComponent(JSON.stringify(db))));pst.value=s;pst.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}
   if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(s).then(()=>toast('Copied. Paste it in a message to yourself.'),()=>toast(ok?'Copied':'Select the text and copy it'));else toast(ok?'Copied. Paste it in a message to yourself.':'Select the text and copy it')};
  const rs=sh.querySelector('#rs');
  rs.onclick=()=>{let d;try{let s=pst.value.replace(/\s+/g,'');if(s.indexOf('SRDATA1:')===0)s=s.slice(8);d=JSON.parse(decodeURIComponent(escape(atob(s))));if(!d||!Array.isArray(d.items)||!Array.isArray(d.deliveries))throw 0}catch(e){return toast('That is not StockRun data')}
   rs.textContent='Replace this phone with '+d.deliveries.length+' deliveries? Tap again';rs.onclick=()=>{try{localStorage.setItem('stockrun_prev',localStorage.getItem(LS)||'')}catch(e){}d.dirty=true;localStorage.setItem(LS,JSON.stringify(d));location.reload()}}})}
function list(){
 const q=hq.trim().toLowerCase();let ev=[];
 if(hf!=='stk')for(const d of db.deliveries){const v=isVoid(d.id);if(v)continue;if(hf==='due'&&totalOf(d)-paidOf(d.id)<=0)continue;ev.push({k:'d',ts:d.ts,date:d.date,d,v})}
 
 if(hf==='all'||hf==='stk')ev=ev.filter(e=>true);
 if(q)ev=ev.filter(e=>e.k==='d'?(shopOf(e.d).toLowerCase().includes(q)||e.d.lines.some(l=>iname(l.itemId,l.name).toLowerCase().includes(q))):(iname(e.m.itemId,e.m.name).toLowerCase().includes(q)));
 ev.sort((a,b)=>(b.date+b.ts)<(a.date+a.ts)?-1:1);
 const box=$('#hl');if(!ev.length){box.innerHTML=emptyBox('hist',q?'No match':'No deliveries yet','Deliveries will show here, newest first.');return}
 let html='',cur='';const dd={};ev.forEach(e=>{if(e.k==='d'){const x=r2(totalOf(e.d)-paidOf(e.d.id));if(x>0)dd[e.date]=r2((dd[e.date]||0)+x)}});
 for(const e of ev){if(e.date!==cur){if(cur)html+='</div>';cur=e.date;html+=`<div class="day" style="display:flex;justify-content:space-between"><span>${dlabel(cur)}</span>${dd[cur]?`<span style="color:var(--red);text-transform:none">Due ${inr(dd[cur])}</span>`:''}</div><div class="list glass">`}
  if(e.k==='d'){const d=e.d,t=totalOf(d),due=r2(t-paidOf(d.id));html+=`<div class="row" data-d="${d.id}" style="${e.v?'opacity:.5':''}"><div class="av" style="background:${col(shopOf(d))}">${esc(shopOf(d)[0].toUpperCase())}</div><div class="m"><div class="t">${esc(shopOf(d))}</div><div class="s">${esc(d.lines.map(l=>l.qty+' '+iname(l.itemId,l.name)).join(', '))}</div></div><div class="r"><b>${inr(t)}</b>${due>0?`<span class="pill r">Due ${inr(due)}</span>`:'<span class="pill g">Paid</span>'}</div></div>`}
  else{const m=e.m;html+=`<div class="row" style="cursor:default"><div class="av" style="background:${m.type==='purchase'?'linear-gradient(145deg,#18b39a,#0c7a69)':'linear-gradient(145deg,#ee9220,#b25f00)'}">${m.type==='purchase'?'+':'±'}</div><div class="m"><div class="t">${esc(iname(m.itemId,m.name))}</div><div class="s">${m.type==='purchase'?'Stock added':'Count corrected'}</div></div><div class="r"><b>${m.qty>0?'+':''}${r2(m.qty)}</b></div></div>`}}
 box.innerHTML=html+'</div>';box.querySelectorAll('[data-d]').forEach(r=>r.onclick=()=>deliverySheet(r.dataset.d))}
function deliverySheet(id){
 const d=db.deliveries.find(x=>x.id===id);if(!d)return;const v=isVoid(id),t=totalOf(d),paid=paidOf(id),due=r2(t-paid);
 const pays=db.payments.filter(p=>p.deliveryId===id).map(p=>`<div class="kv"><span>${dlabel(p.date)}</span><b>${inr(p.amount)}</b></div>`).join('');
 openSheet(`<h2>${esc(shopOf(d))}</h2><div class="sub">${dfull(d.date)}</div>
 <div class="form glass" style="padding:4px 16px">${d.lines.map(l=>`<div class="kv"><span>${l.qty} ${esc(l.unit)} ${esc(iname(l.itemId,l.name))} × ${inr(l.price)}</span><b>${inr(l.qty*l.price)}</b></div>`).join('')}<div class="kv"><span style="color:var(--ink)">Total</span><b style="font-size:19px">${inr(t)}</b></div></div>
 <div class="day">Money</div><div class="form glass" style="padding:4px 16px">${pays||'<div class="kv"><span>Nothing received yet</span><b>AED 0</b></div>'}<div class="kv"><span>Received</span><b style="color:var(--green)">${inr(paid)}</b></div><div class="kv"><span>Still due</span><b style="color:${due>0?'var(--red)':'var(--green)'}">${inr(due)}</b></div></div>
 ${due>0?`<div class="gap"></div><div class="form glass">${field('pa','Received now','n','up to '+due,'','AED')}</div><div class="gap"></div><button class="btn" id="pay">Record</button>`:''}`,sh=>{
  const pb=sh.querySelector('#pay');if(pb)pb.onclick=()=>{const a=num(sh.querySelector('#pa').value);if(a<=0)return toast('Enter an amount');if(a>due+.001)return toast('That is more than the amount due');pay(id,a,todayStr());closeSheet();toast('Recorded');render()};})}

function boot(){try{Sync.init();render()}catch(e){console.error(e);const m=document.getElementById('main');if(m)m.innerHTML='<div style="padding:40px 24px;color:#fff;font-size:18px"><b>Something went wrong.</b><br><br>Your data is safe on this phone.<br><br><small style="color:#aab">'+String(e&&e.message||e).replace(/[<>&]/g,'')+'</small></div>'}}
boot();window.__srOK=1;try{sessionStorage.removeItem('srr')}catch(e){}
addEventListener('error',ev=>{const m=document.getElementById('main');if(m&&!m.children.length)m.innerHTML='<div style="padding:40px 24px;color:#fff;font-size:18px"><b>Something went wrong.</b><br><br>Your data is safe on this phone.<br><br><small style="color:#aab">'+String(ev.message||'').replace(/[<>&]/g,'')+'</small></div>'});
if('serviceWorker'in navigator&&!window.StockRunApp)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
