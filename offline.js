// Only static navigations. Never intercept API requests or cache player data.
const base=self.registration.scope;
const cacheName='aetherglass-pages-1';
const valid=/^(?:index\.html|Records\.html|versions\/v\d+\.\d+\.\d+(?:-beta)?\/(?:Aetherglass|Records)\.html)?$/;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const r=event.request,url=new URL(r.url);
  if(r.method!=='GET'||r.mode!=='navigate'||!url.href.startsWith(base))return;
  const page=url.href.slice(base.length).split('?')[0];
  if(!valid.test(page))return;
  event.respondWith((async()=>{
    let cache,hit;
    const key=base+page;
    try{
      cache=await caches.open(cacheName);
      hit=await cache.match(key);
    }catch{/* Online navigation still works when storage is unavailable. */}
    if(hit&&page.startsWith('versions/'))return hit;
    try{
      const reply=await fetch(r);
      if(reply.ok&&!reply.redirected){
        if(cache)await cache.put(key,reply.clone()).catch(()=>{});
        return reply;
      }
      return hit||reply;
    }catch(error){if(hit)return hit;throw error}
  })());
});
