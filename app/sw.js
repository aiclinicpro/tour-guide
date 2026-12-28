/* AI Tour Guide, iPhone and web version: every file comes from the phone once the guide is stored */
const D='tg-data',M='tg-meta',K=self.registration.scope;let cur=null;
const load=async()=>{const r=await(await caches.open(M)).match(K+'_cur');cur=r?await r.json():null;return cur};
self.addEventListener('install',e=>e.waitUntil(caches.open(M).then(c=>c.addAll(['./','sw-ok.txt','icon-180.png','app.webmanifest'].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
/* One version is live at a time (_cur). The one before it (_prev) stays until the new one has opened well.
   Three openings without that sign: go back to _prev, and skip the broken version. */
const save=(k,v)=>caches.open(M).then(c=>c.put(K+k,new Response(JSON.stringify(v)))),read=async k=>{const r=await(await caches.open(M)).match(K+k);return r?r.json():null};
async function opening(){if(!cur||cur.ok!==0)return;cur.n=(cur.n||0)+1;if(cur.n<=3)return save('_cur',cur);const p=await read('_prev');if(!p){cur.ok=1;return save('_cur',cur)}p.skip=cur.v;p.ok=1;cur=p;await save('_cur',p);await(await caches.open(M)).delete(K+'_prev')}
async function good(){await load();if(!cur||cur.ok!==0)return;cur.ok=1;await save('_cur',cur);await(await caches.open(M)).delete(K+'_prev');const keep=new Set(Object.values(cur.files).flatMap(f=>f[1])),c=await caches.open(D);for(const r of await c.keys())if(!keep.has(r.url.split('/_/')[1]))await c.delete(r)}
self.addEventListener('message',e=>{if(e.data==='ok')e.waitUntil(good().then(()=>e.ports[0]&&e.ports[0].postMessage(1)));if(e.data==='cur')e.waitUntil(load().then(()=>e.ports[0]&&e.ports[0].postMessage(1)))});
/* a photo that has not arrived yet: take only its own bytes out of the pack, check them, keep them */
async function grab(h){const p=cur.parts&&cur.parts[h];if(!p||!navigator.onLine)return null;const r=await fetch(K+'pk/'+p[0],{headers:{Range:`bytes=${p[1]}-${p[1]+p[2]-1}`},signal:AbortSignal.timeout?AbortSignal.timeout(20000):undefined});if(!r.ok)return null;let a=await r.arrayBuffer();if(r.status===200)a=a.slice(p[1],p[1]+p[2]);
 if([...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].slice(0,10).map(v=>v.toString(16).padStart(2,'0')).join('')!==h)return null;await(await caches.open(D)).put(K+'_/'+h,new Response(a));return new Response(a)}
const later=()=>new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360"><rect width="480" height="360" fill="#123566"/><g fill="#e8c385" font-family="sans-serif" text-anchor="middle"><text x="240" y="172" font-size="26">الصورة دي لسه ما نزلتش</text><text x="240" y="212" font-size="22">This photo is not downloaded yet</text></g></svg>',{headers:{'Content-Type':'image/svg+xml','Cache-Control':'no-store'}});
async function file(f,req){const c=await caches.open(D),b=[];for(const h of f[1]){const r=await c.match(K+'_/'+h)||await grab(h).catch(()=>null);if(!r)return null;b.push(await r.blob())}
 const all=new Blob(b,{type:f[0]}),H={'Content-Type':f[0],'Accept-Ranges':'bytes'},m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
 if(!m)return new Response(all,{headers:{...H,'Content-Length':all.size}});
 let s=m[1]===''?Math.max(0,all.size-+m[2]):+m[1],e=m[1]===''||m[2]===''?all.size-1:Math.min(+m[2],all.size-1);
 if(s>e)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+all.size}});
 return new Response(all.slice(s,e+1,f[0]),{status:206,headers:{...H,'Content-Range':`bytes ${s}-${e}/${all.size}`,'Content-Length':e-s+1}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(K))return;const p=decodeURIComponent(u.href.slice(K.length).split(/[?#]/)[0]);
 if(p==='idx.json'||p.startsWith('pk/')||p==='sw.js')return;
 e.respondWith((async()=>{const nav=e.request.mode==='navigate';if(nav||!cur)await load();if(nav&&!u.searchParams.has('setup'))await opening();
  if(cur&&!u.searchParams.has('setup')){const f=cur.files[nav&&(p===''||p==='index.html')?'index.html':p];if(f){const r=await file(f,e.request);if(r)return r;if(f[0]==='image/webp')return later();if(!nav)return Response.error()}}
  const m=await(await caches.open(M)).match(nav?K:u.href);
  try{const r=await fetch(e.request);if(r.ok||!m)return r;return m}catch(x){return m||Response.error()}})())});
