'use strict';
// Only the helper constructs a V1 URL. Never log URLs, response bodies or fetch errors.
const {parsePercent}=require('./src/percentile');
const positive=value=>Number.isSafeInteger(value)&&value>0;
const same=(a,b)=>typeof a==='string' && a.toLowerCase()===b.toLowerCase();
const cleanJob=value=>String(value).replaceAll(' ','').toLowerCase();
const failure=reason=>Object.assign(new Error('FFLogs V1 unavailable'),{reason});

function catalog(raw) {
  if(!Array.isArray(raw)) throw failure('catalog');
  const zones=[];
  for(const zone of raw) {
    if(!positive(zone?.id)||typeof zone.name!=='string'||!Array.isArray(zone.encounters)) continue;
    const encounters=zone.encounters.filter(e=>positive(e?.id)&&typeof e.name==='string')
      .map(({id,name})=>({id,name}));
    if(!encounters.length) continue;
    let difficulties=Array.isArray(zone.difficulties)?zone.difficulties
      .filter(d=>positive(d?.id)&&typeof d.name==='string').map(({id,name})=>({id,name})):[];
    // V1's Zone schema omits difficulty metadata. Offer explicit filters for
    // the two common FF difficulty IDs. An absent result never falls back.
    if(!difficulties.length) difficulties=[{id:100,name:'Standard · 100'},{id:101,name:'Savage · 101'}];
    zones.push({id:zone.id,name:zone.name,encounters,difficulties});
  }
  if(!zones.length) throw failure('catalog');
  return zones;
}

function rest(key,request=fetch) {
  let zones,classes,blocked=0;
  const controller=new AbortController();
  async function get(path,params={}) {
    if(controller.signal.aborted) throw failure('changed');
    if(Date.now()<blocked) throw failure('limited');
    const url=new URL('https://www.fflogs.com/v1/'+path);
    url.search=new URLSearchParams({...params,api_key:key});
    let res;
    try {
      res=await request(url.href,{method:'GET',redirect:'error',cache:'no-store',
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});
    } catch {throw failure('network')}
    if(res.status===401||res.status===403) throw failure('denied');
    if(res.status===429) {blocked=Date.now()+60000;throw failure('limited')}
    if(!res.ok) throw failure('service');
    let data;
    try {data=await res.json()} catch {throw failure('service')}
    if(data?.status===401||data?.status===403) throw failure('denied');
    if(!Array.isArray(data)) throw failure('service');
    return data;
  }
  async function test() {
    const next=catalog(await get('zones'));
    zones=next;
    return zones;
  }
  async function jobName(row) {
    // Live FF responses usually name the job. The V1 schema also permits a spec ID.
    if(!positive(Number(row.spec))) return row.spec;
    if(!classes) classes=get('classes').catch(e=>{classes=null;throw e});
    const matches=(await classes).filter(c=>c && (c.id===Number(row.class)||same(c.name,row.class)))
      .flatMap(c=>Array.isArray(c.specs)?c.specs:[]).filter(s=>s?.id===Number(row.spec));
    return matches.length===1?matches[0].name:null;
  }
  async function records({name,slug,region,spec,boss,difficulty,zone},metric,report,history=false) {
    // Old saved links don't carry a zone. Only infer it for a unique boss.
    const candidates=zones.filter(z=>(!zone||z.id===zone)&&z.encounters.some(e=>e.id===boss));
    if(candidates.length!==1) return [];
    const path=[name,slug,region].map(encodeURIComponent).join('/');
    const rows=await get((report||history?'parses':'rankings')+'/character/'+path,{
      zone:candidates[0].id,encounter:boss,metric,timeframe:'today'
    });
    const ranks=[];
    for(const r of rows) {
      if(!r||r.hidden||r.estimated||r.private||Number(r.encounterID)!==boss||
        (difficulty!=null&&Number(r.difficulty)!==difficulty)||
        (r.metric!=null&&!same(r.metric,metric)&&!(metric==='dps'&&same(r.metric,'adps')))||
        (r.characterName!=null&&!same(r.characterName,name))||
        (r.server!=null&&!same(r.server,slug))||
        (r.serverRegion!=null&&!same(r.serverRegion,region))||
        cleanJob(await jobName(r))!==cleanJob(spec)) continue;
      if(report && (r.reportID!==report.code||Number(r.fightID)!==report.fight||
          (r.duration!=null && (!Number.isFinite(Number(r.duration)) || Math.abs(Number(r.duration)/1000-report.seconds)>10)))) continue;
      ranks.push(r);
    }
    return ranks;
  }
  async function parse(vars,metric,report) {
    const rows=await records(vars,metric,report);
    const value=rows.length===1?rows[0].total:null;
    return Number.isFinite(value)&&value>=0?value:null;
  }
  async function placement(vars) {
    const ranks=await records(vars,'rdps');
    if(ranks.length!==1) return null;
    const r=ranks[0];
    if(!positive(r.rank)||(r.outOf!=null&&r.rank>Number(r.outOf))) return null;
    return {rank:r.rank,percentile:parsePercent(r.percentile,r.rankPercent,r.todayPercent)};
  }
  const rank=async vars=>(await placement(vars))?.rank??null;
  return {test,rank,placement,parse,history:vars=>records(vars,'rdps',null,true),close:()=>controller.abort()};
}
module.exports={rest};
