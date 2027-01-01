'use strict';
// Node 22+ companion. Only the public FF Logs client API is used.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const jobs={
  PLD:'Paladin',WAR:'Warrior',DRK:'DarkKnight',GNB:'Gunbreaker',
  WHM:'WhiteMage',SCH:'Scholar',AST:'Astrologian',SGE:'Sage',
  DRG:'Dragoon',MNK:'Monk',NIN:'Ninja',SAM:'Samurai',RPR:'Reaper',VPR:'Viper',
  BRD:'Bard',MCH:'Machinist',DNC:'Dancer',BLM:'BlackMage',SMN:'Summoner',
  RDM:'RedMage',PCT:'Pictomancer',BLU:'BlueMage'
};
// Public World IDs from the FFXIV World sheet. Unknown worlds never get a default region.
const worlds=new Map();
for(const [region,list] of Object.entries({
  NA:'34:Brynhildr 35:Famfrit 37:Mateus 40:Jenova 41:Zalera 53:Exodus 54:Faerie 55:Lamia 57:Siren 62:Diabolos 63:Gilgamesh 64:Leviathan 65:Midgardsormr 73:Adamantoise 74:Coeurl 75:Malboro 77:Ultros 78:Behemoth 79:Cactuar 81:Goblin 91:Balmung 93:Excalibur 95:Hyperion 99:Sargatanas 404:Marilith 405:Seraph 406:Halicarnassus 407:Maduin 408:Cuchulainn 409:Kraken 410:Rafflesia 411:Golem',
  EU:'33:Twintania 36:Lich 39:Omega 42:Zodiark 56:Phoenix 66:Odin 67:Shiva 71:Moogle 80:Cerberus 83:Louisoix 85:Spriggan 97:Ragnarok 400:Sagittarius 401:Phantom 402:Alpha 403:Raiden',
  JP:'23:Asura 24:Belias 28:Pandaemonium 29:Shinryu 30:Unicorn 31:Yojimbo 32:Zeromus 43:Alexander 44:Anima 45:Carbuncle 46:Fenrir 47:Hades 48:Ixion 49:Kujata 50:Typhon 51:Ultima 52:Valefor 58:Garuda 59:Ifrit 60:Ramuh 61:Titan 68:Atomos 69:Bahamut 70:Chocobo 72:Tonberry 76:Tiamat 82:Mandragora 90:Aegis 92:Durandal 94:Gungnir 96:Masamune 98:Ridill',
  OC:'21:Ravana 22:Bismarck 86:Sephirot 87:Sophia 88:Zurvan'
})) for(const entry of list.split(' ')) {
  const [id,name]=entry.toLowerCase().split(':');
  worlds.set(id,{slug:name,region});
  worlds.set(name,{slug:name,region});
}

const catalogQuery=`query Catalog { worldData { zones {
  id name encounters { id name } difficulties { id name }
} } }`;
const characterQuery=`query CharacterRank($name:String!, $slug:String!, $region:String!,
  $boss:Int!, $difficulty:Int, $spec:String!) {
  characterData { character(name:$name,serverSlug:$slug,serverRegion:$region) {
    id name hidden server { slug }
    encounterRankings(encounterID:$boss,difficulty:$difficulty,specName:$spec,
      metric:rdps,compare:Rankings,timeframe:Today,includePrivateLogs:false)
  } }
}`;
// The top-level allStars list is a tier score. Only use the boss row.
const profileQuery=`query BossProfile($name:String!, $slug:String!, $region:String!, $zone:Int!, $difficulty:Int!) {
  characterData { character(name:$name,serverSlug:$slug,serverRegion:$region) {
    id name hidden server { slug }
    zoneRankings(zoneID:$zone,difficulty:$difficulty,partition:-1,
      metric:rdps,compare:Rankings,includePrivateLogs:false)
  } }
}`;
async function profilePlace(query,{name,slug,region,zone,difficulty,boss}) {
  const c=(await query(profileQuery,{name,slug,region,zone,difficulty}))?.characterData?.character;
  const missing=reason=>({rank:null,reason});
  if(!c || c.hidden!==false || !positive(c.id) || c.name?.toLowerCase()!==name.toLowerCase()
     || c.server?.slug?.toLowerCase()!==slug) return missing('profile');
  const z=c.zoneRankings;
  if(!Array.isArray(z?.rankings) || (z.difficulty!=null && Number(z.difficulty)!==difficulty)
    || (z.zoneID!=null && Number(z.zoneID)!==zone)
    || (z.metric && String(z.metric).toLowerCase()!=='rdps')) return missing('zone');
  const rows=z.rankings.filter(r=>Number(r?.encounter?.id)===boss && !r.hidden && !r.private
    && !r.estimated && (r.difficulty==null || Number(r.difficulty)===difficulty));
  if(rows.length!==1)return missing(rows.length?'ambiguous':'encounter');
  const row=rows[0], stars=row.allStars;
  const rank=position(stars?.rank);
  if(!rank || stars.hidden || stars.private) return missing('stars');
  return {rank,percentile:parsePercent(row.rankPercent,row.bestPercent)};
}
const reportQuery=`query BestLog($code:String!,$fight:Int!,$boss:Int!) {
  reportData { report(code:$code) {
    rankings(fightIDs:[$fight],encounterID:$boss,playerMetric:rdps,compare:Rankings,timeframe:Today)
  } }
}`;
const positive=n=>Number.isSafeInteger(n)&&n>0;
function position(raw) {
  if(typeof raw==='string' && /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw))
    raw=Number(raw.replaceAll(',',''));
  return positive(raw)?raw:null;
}
const sameJob=(raw,spec)=>String(raw).replaceAll(' ','').toLowerCase()===spec.toLowerCase();
const {parsePercent}=require('./src/percentile');
async function placement(query,vars) {
  const c=(await query(characterQuery,vars))?.characterData?.character;
  if(!c || c.hidden!==false || !positive(c.id) || c.name?.toLowerCase()!==vars.name.toLowerCase()
    || c.server?.slug?.toLowerCase()!==vars.slug) return null;
  const result=c.encounterRankings;
  if(!Array.isArray(result?.ranks) || (vars.difficulty && Number(result.difficulty)!==vars.difficulty)
    || (result.metric && result.metric.toLowerCase()!=='rdps')) return null;
  // The character response can include percentiles only. Use its best public
  // kill as a pointer to the actual numeric placement in the report.
  const kills=result.ranks.filter(k=>k && !k.hidden && !k.private && sameJob(k.spec,vars.spec));
  const score=k=>Number(k.rDPS ?? k.amount ?? k.todayPercent ?? k.rankPercent ?? -1);
  const best=kills.sort((a,b)=>score(b)-score(a))[0];
  if(!best) return null;
  const direct=position(best.rank);
  const percentile=parsePercent(best.todayPercent,best.rankPercent,best.percentile);
  if(direct) return {rank:direct,percentile};
  const ref=best.report;
  if(!/^[A-Za-z0-9]{8,32}$/.test(ref?.code||'') || !positive(ref.fightID)) return null;
  const data=(await query(reportQuery,{boss:vars.boss,code:ref.code,fight:ref.fightID}))
    ?.reportData?.report?.rankings?.data;
  if(!Array.isArray(data) || data.length!==1) return null;
  const matches=Object.values(data[0]?.roles||{}).flatMap(role=>role?.characters||[])
    .filter(p=>p && !p.id_2 && Number(p.id)===c.id && sameJob(p.class,vars.spec));
  if(matches.length!==1) return null;
  const row=matches[0],rank=position(row.rank);
  return rank?{rank,percentile:parsePercent(row.todayPercent,row.rankPercent,row.percentile,percentile)}:null;
}
async function lookup(query,vars) {
  return (await placement(query,vars))?.rank??null;
}

function api(id,secret,request=fetch) {
  let auth,expires=0,blocked=0;
  async function post(url,headers,body) {
    const res=await request('https://www.fflogs.com/'+url,{
      method:'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(10000)
    });
    if(res.status===401) expires=0;
    if(res.status===429) blocked=Date.now()+60000;
    if(!res.ok) throw Error('FF Logs HTTP '+res.status);
    return res.json();
  }
  async function login() {
    const token=await post('oauth/token',{'Content-Type':'application/x-www-form-urlencoded'},
      new URLSearchParams({grant_type:'client_credentials',client_id:id,client_secret:secret}));
    if(!token.access_token) throw Error('FF Logs sign-in failed');
    expires=Date.now()+1000*(Number(token.expires_in||3600)-60);
    return token.access_token;
  }
  return async(query,variables={})=>{
    if(Date.now()<blocked) throw Error('Rate limit');
    if(!auth || Date.now()>=expires) {
      expires=Infinity;
      auth=login().catch(e=>{expires=0;throw e});
    }
    const json=await post('api/v2/client',{'Content-Type':'application/json',Authorization:'Bearer '+await auth},
      JSON.stringify({query,variables}));
    if(json.errors?.length && !json.data) throw Error('FF Logs query failed');
    if(json.errors?.length && !json.data?.characterData?.character && !json.data?.reportData?.report)
      return null;
    return json.data;
  };
}

// FFLogs calls adjusted DPS "dps" in both public ranking APIs.
const metrics={rdps:'rdps',ndps:'ndps',adps:'dps'};
async function parseV2(query,vars,metric,report) {
  const q=characterQuery.replace('metric:rdps','metric:'+metric);
  const c=(await query(q,vars))?.characterData?.character;
  if(c?.hidden!==false || !positive(c.id) || c.name?.toLowerCase()!==vars.name.toLowerCase()
      || c.server?.slug?.toLowerCase()!==vars.slug) return null;
  const result=c.encounterRankings;
  const label=metric==='dps'?'aDPS':metric[0]+'DPS';
  if(!Array.isArray(result?.ranks) || (vars.difficulty && Number(result.difficulty)!==vars.difficulty)
      || (result.metric && ![metric,label.toLowerCase()].includes(result.metric.toLowerCase()))) return null;
  const rows=result.ranks.filter(p=>p && sameJob(p.spec,vars.spec) && !p.hidden && !p.private &&
    p.report?.code===report.code && Number(p.report.fightID)===report.fight &&
    (p.duration==null || Math.abs(Number(p.duration)/1000-report.seconds)<=10));
  if(rows.length!==1) return null;
  const amount=rows[0][label]??rows[0].amount;
  return Number.isFinite(amount)&&amount>=0?amount:null;
}
const {compareHistory}=require('./personal');
async function historyV2(query,vars) {
  const c=(await query(characterQuery,vars))?.characterData?.character;
  const result=c?.encounterRankings;
  if(c?.hidden!==false || !positive(c.id) || c.name?.toLowerCase()!==vars.name.toLowerCase() ||
     c.server?.slug?.toLowerCase()!==vars.slug || !Array.isArray(result?.ranks) ||
     Number(result.difficulty)!==vars.difficulty || (result.metric && result.metric.toLowerCase()!=='rdps') ||
     (result.encounterID!=null && Number(result.encounterID)!==vars.boss)) return [];
  return result.ranks.filter(p=>p && sameJob(p.spec,vars.spec) &&
    (p.difficulty==null || Number(p.difficulty)===vars.difficulty) &&
    (p.encounterID==null || Number(p.encounterID)===vars.boss) &&
    (p.metric==null || p.metric.toLowerCase()==='rdps'));
}
const {rest}=require('./v1');
const {randomUUID}=require('node:crypto');
// Cache only the two static overlay pages. Never intercept API calls or updates.
function offlineWorker(){
  const pages=['/Aetherglass.html','/Records.html'];
  const cacheName='aetherglass-offline-v1';
  self.addEventListener('install',event=>event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    await cache.addAll(pages);
    await self.skipWaiting();
  })()));
  self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
  self.addEventListener('fetch',event=>{
    const req=event.request, url=new URL(req.url);
    const page=url.pathname==='/'?pages[0]:url.pathname;
    if(req.method!=='GET'||req.mode!=='navigate'||url.origin!==self.location.origin||!pages.includes(page))return;
    event.respondWith((async()=>{
      try{
        const live=await fetch(page,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3500)});
        if(live.ok){
          if(live.headers.get('X-Aetherglass-Page')==='1'){
            try{await (await caches.open(cacheName)).put(page,live.clone())}catch{}
          }
          return live;
        }
      }catch{}
      try{
        const copy=await (await caches.open(cacheName)).match(page);
        if(copy)return copy;
      }catch{}
      return new Response('<p style="color:white;background:#192334">Start the Aetherglass helper and reload the overlay.</p>',
        {headers:{'Content-Type':'text/html; charset=utf-8'}});
    })());
  });
}

function offlineStatus(){
  const label=document.createElement('small');
  const target=document.getElementById('ffState');
  if(target)target.before(label);
  label.textContent='Offline startup unavailable. Keep the helper open or use the local HTML file.';
  if(!navigator.serviceWorker)return;
  async function check(){
    if(!navigator.serviceWorker.controller)await navigator.serviceWorker.register('/aetherglass-worker.js');
    await navigator.serviceWorker.ready;
    if(await caches.match('/Aetherglass.html',{cacheName:'aetherglass-offline-v1'}))
      label.textContent='Offline copy ready in this browser. FFLogs and installation require the helper.';
  }
  check().catch(()=>{});
}

function companion(query=null,request=fetch,pairCode='') {
  let v1=null,version=randomUUID(),testing=false;
  const status=()=>({mode:v1?'v1':query?'v2':'none',version});
  function activate(next,zones) {
    if(v1 && v1!==next) v1.close();
    v1=next;
    version=randomUUID();
    cache.clear();
    if(zones) cache.set('catalog',{promise:Promise.resolve(zones),until:Date.now()+900000});
  }
  const cache=new Map(),queue=[];
  let active=0;
  function pump() {
    while(active<3 && queue.length) {
      active++;
      queue.shift()().finally(()=>{active--;pump()});
    }
  }
  function cached(key,work,ttl=900000) {
    const old=cache.get(key);
    if(old && old.until>Date.now()) return old.promise;
    if(queue.length>48) throw Error('Busy');
    const promise=new Promise((resolve,reject)=>{
      queue.push(()=>work().then(resolve,reject));
      pump();
    });
    const entry={promise,until:Date.now()+ttl};
    promise.catch(()=>{entry.until=Date.now()+60000});
    cache.set(key,entry);
    if(cache.size>512) cache.delete(cache.keys().next().value);
    return promise;
  }
  return http.createServer(async(req,res)=>{
    const host='127.0.0.1:'+req.socket.localPort;
    const send=(code,data,html=false)=>{
      res.writeHead(code,{'Content-Type':(html?'text/html':'application/json')+'; charset=utf-8',
        'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
        'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
        'Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'});
      res.end(html?data:JSON.stringify(data));
    };
    try {
      if(req.headers.host!==host) return send(403,{});
      const route=req.url.split('?')[0];
      if(req.method==='GET' && route==='/aetherglass-worker.js'){
        res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
        return res.end('('+offlineWorker.toString()+')();');
      }
      if(req.method==='GET' && ['/','/Aetherglass.html','/Records.html'].includes(route)){
        const page=fs.readFileSync(path.join(__dirname,route==='/'?'Aetherglass.html':route.slice(1)),'utf8');
        res.setHeader('X-Aetherglass-Page','1');
        return send(200,page.replace('</body>',()=>'<script>('+offlineStatus.toString()+')();</script></body>'),true);
      }
      if(req.method==='GET' && route==='/Demo.html')
        return send(200,fs.readFileSync(path.join(__dirname,'Demo.html')),true);
      const web=req.headers.origin==='https://toxicrayquaza.github.io';
      if(web){
        if(!pairCode||!['/connection','/verify','/catalog','/rank','/parse','/personal-best'].includes(route))return send(403,{});
        res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
        res.setHeader('Vary','Origin');
        if(req.method==='OPTIONS'){
          res.setHeader('Access-Control-Allow-Methods','POST');
          res.setHeader('Access-Control-Allow-Headers','Content-Type, X-AG-Pair');
          res.setHeader('Access-Control-Allow-Private-Network','true');
          return send(204,{});
        }
        if(req.headers['x-ag-pair']!==pairCode)return send(403,{});
      }
      if(req.method!=='POST' || (!web && req.headers.origin!=='http://'+host) ||
          req.headers['content-type']!=='application/json') return send(403,{});
      if(route==='/connection') return send(200,status());
      // Always cross the network for a test, independently of the ranking cache.
      if(route==='/verify'){
        if(testing)return send(409,{reason:'busy'});
        if(!v1&&!query)return send(409,{reason:'missing'});
        testing=true;
        try {
          const zones=v1?await v1.test():(await query(catalogQuery))?.worldData?.zones;
          if(!Array.isArray(zones)||!zones.some(z=>z?.encounters?.some(e=>positive(e?.id))))
            return send(502,{reason:'catalog'});
          cache.set('catalog',{promise:Promise.resolve(zones),until:Date.now()+900000});
          return send(200,status());
        } catch(error){
          return send(502,{reason:v1?error.reason||'service':'service'});
        } finally {testing=false}
      }
      if(route==='/forget') {
        if(testing) return send(409,{reason:'busy'});
        if(v1) activate(null);
        return send(200,status());
      }
      if(route==='/catalog') {
        if(!query&&!v1) return send(409,{reason:'missing'});
        const current=v1;
        const zones=await cached('catalog',async()=>{
          if(current) return current.test();
          const list=(await query(catalogQuery))?.worldData?.zones;
          if(!Array.isArray(list)) throw Error('No zones');
          return list;
        });
        return send(200,zones);
      }
      if(route!=='/install-update' && route!=='/rank' && route!=='/test' && route!=='/parse' && route!=='/personal-best') return send(404,{});
      let raw='';
      req.setEncoding('utf8');
      for await(const part of req) {
        raw+=part;
        if(raw.length>1024) return send(413,{});
      }
      let input;
      try{input=JSON.parse(raw)}catch{return send(400,{})}
      if(route==='/install-update'){
        if(req.headers['x-aetherglass']!=='install')return send(403,{});
        try{
          const backup=await require('./installer').install(input?.tag);
          return send(200,{backup,installed:input.tag});
        }catch{return send(409,{reason:'update-failed'})}
      }
      if(route==='/test') {
        const key=input?.key??'';
        if(typeof key!=='string'||(key!==''&&!/^[\x21-\x7e]{1,256}$/.test(key)))
          return send(400,{reason:'format'});
        if(testing) return send(409,{reason:'busy'});
        const next=key?rest(key,request):v1;
        if(!next) return send(400,{reason:'missing'});
        testing=true;
        try {
          const zones=await next.test();
          activate(next,zones);
          return send(200,status());
        } catch (error) {
          if(next!==v1) next.close();
          return send(502,{reason:error.reason||'service'});
        } finally {testing=false}
      }
      if(!query&&!v1) return send(409,{reason:'missing'});
      const {name,world,job,boss,difficulty,zone}=input||{};
      const home=worlds.get(String(world).toLowerCase());
      if(!home) return send(200,{rank:null,unknownWorld:true});
      if(typeof name!=='string' || !/^[\p{L}'-]{1,20} [\p{L}'-]{1,20}$/u.test(name)
        || !Object.hasOwn(jobs,job) || !positive(boss) || (zone!=null&&!positive(zone)) || (difficulty!=null&&!positive(difficulty)))
        return send(400,{});
      const vars={name,...home,spec:jobs[job],boss,difficulty:difficulty??null};
      const current=v1;
      if(zone && (current || route==='/rank')) vars.zone=zone;
      if(route==='/personal-best') {
        const {start,seconds,code,fight}=input;
        if(!positive(difficulty)||!positive(start)||start<1e12||start>Date.now()+15000||
           !positive(seconds)||((code!=null||fight!=null) &&
             (typeof code!=='string'||!/^[A-Za-z0-9]{8,32}$/.test(code)||!positive(fight)))) return send(400,{});
        // Share overlapping requests briefly, without the normal 15-minute rank cache.
        const session=version;
        const rows=await cached(JSON.stringify(['history',vars]),()=>current?
          current.history(vars):historyV2(query,vars),3000);
        if(session!==version) return send(409,{reason:'changed'});
        return send(200,compareHistory(rows,{start,seconds,code,fight}));
      }
      if(route==='/parse') {
        const {code,fight,seconds,metric}=input;
        if(typeof code!=='string'||!/^[A-Za-z0-9]{8,32}$/.test(code)||!positive(fight)||
           !positive(seconds)||typeof metric!=='string'||!Object.hasOwn(metrics,metric)) return send(400,{});
        const report={code,fight,seconds};
        const value=await cached(JSON.stringify([vars,report,metric]),()=>current?
          current.parse(vars,metrics[metric],report):parseV2(query,vars,metrics[metric],report));
        if(current!==v1) return send(409,{reason:'changed'});
        return send(200,{value});
      }
      const profile=!current && zone && difficulty;
      const key=profile?[name,home.slug,home.region,zone,difficulty,boss]:vars;
      const result=await cached(JSON.stringify(key),()=>current?current.placement(vars):
        profile?profilePlace(query,vars):placement(query,vars));
      if(profile && require.main===module) console.log('All Stars · boss '+boss+' · '+(result.reason||'rank found'));
      if(current!==v1) return send(409,{reason:'changed'});
      send(200,result??{rank:null});
    } catch {send(503,{error:'FF Logs unavailable'})}
  });
}
if(require.main===module) {
  const {FFLOGS_CLIENT_ID:id,FFLOGS_CLIENT_SECRET:secret}=process.env;
  const query=id&&secret?api(id,secret):null;
  const pairCode=require('node:crypto').randomBytes(12).toString('base64url');
  companion(query,fetch,pairCode).on('error',err=>{
    console.error(err.code==='EADDRINUSE'?'Port 17362 is in use. Close the previous helper and restart.':'Could not start the local helper.');
    process.exitCode=1;
  }).listen(17362,'127.0.0.1',()=>{
    console.log('Optional hosted meter pairing code (private until restart): '+pairCode);
    console.log('Open http://127.0.0.1:17362/Aetherglass.html in MiniParse. Keep this window open.');
    console.log(query?'FFLogs V2 configured. Per-boss All Stars, all jobs and patches.':'Enter your personal V1 key in Meter settings and select Test Connection.');
  });
}
module.exports={profilePlace,placement,parseV2,api,companion,lookup,position,jobs};
