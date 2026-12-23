/* AI Tour Guide, iPhone and web version: every file comes from the phone once the guide is stored */
const D='tg-data',M='tg-meta',K=self.registration.scope;let cur=null;
const load=async()=>{const r=await(await caches.open(M)).match(K+'_cur');cur=r?await r.json():null;return cur};
self.addEventListener('install',e=>e.waitUntil(caches.open(M).then(c=>c.addAll(['./','sw-ok.txt','icon-180.png','app.webmanifest'].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='cur')e.waitUntil(load().then(()=>e.ports[0]&&e.ports[0].postMessage(1)))});
async function file(f,req){const c=await caches.open(D),b=[];for(const h of f[1]){const r=await c.match(K+'_/'+h);if(!r)return null;b.push(await r.blob())}
 const all=new Blob(b,{type:f[0]}),H={'Content-Type':f[0],'Accept-Ranges':'bytes'},m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range')||'');
 if(!m)return new Response(all,{headers:{...H,'Content-Length':all.size}});
 let s=m[1]===''?Math.max(0,all.size-+m[2]):+m[1],e=m[1]===''||m[2]===''?all.size-1:Math.min(+m[2],all.size-1);
 if(s>e)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+all.size}});
 return new Response(all.slice(s,e+1,f[0]),{status:206,headers:{...H,'Content-Range':`bytes ${s}-${e}/${all.size}`,'Content-Length':e-s+1}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(K))return;const p=decodeURIComponent(u.href.slice(K.length).split(/[?#]/)[0]);
 if(p==='idx.json'||p.startsWith('pk/')||p==='sw.js')return;
 e.respondWith((async()=>{const nav=e.request.mode==='navigate';if(nav||!cur)await load();
  if(cur&&!u.searchParams.has('setup')){const f=cur.files[nav&&(p===''||p==='index.html')?'index.html':p];if(f){const r=await file(f,e.request);if(r)return r}}
  const m=await(await caches.open(M)).match(nav?K:u.href);
  try{const r=await fetch(e.request);if(r.ok||!m)return r;return m}catch(x){return m||Response.error()}})())});
