'use strict';
// MiniParse's export variables are mostly strings. Prefer raw counters to display abbreviations.
const stats = {
  dps: {label:'DPS', total:'damage', title:'Damage dealt'},
  rdps: {label:'rDPS', total:'rdps', adjusted:true, title:'Raid-contributing DPS'},
  ndps: {label:'nDPS', total:'ndps', adjusted:true, title:'Neutral DPS'},
  adps: {label:'aDPS', total:'adps', adjusted:true, title:'Adjusted DPS'},
  hps: {label:'HPS', total:'healing', title:'Healing done'},
  taken: {label:'Taken', total:'taken', title:'Damage taken'}
};
function parseNumber(input) {
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  let value = String(input ?? '').trim().replace(/[\s%'’\u202f]/g,'');
  if (!value || !/^[+-]?[\d.,]+$/.test(value)) return null;
  if (value.includes(',') && value.includes('.')) {
    value = value.lastIndexOf(',') > value.lastIndexOf('.')
      ? value.replace(/\./g,'').replace(',','.') : value.replace(/,/g,'');
  } else if (/^\d{1,3}(,\d{3})+$/.test(value)) value = value.replace(/,/g,'');
  else value = value.replace(',','.');
  return Number.isFinite(+value) ? +value : null;
}
function number(input) {
  return parseNumber(input) ?? 0;
}
// A measured zero is rankable. Missing or invalid ACT fields stay unknown.
function measurement(input) {
  const value = parseNumber(input);
  return value != null && value >= 0 ? value : null;
}
function encounterStat(rate, total, duration) {
  if (duration > 0) {
    if (rate == null && total != null) rate = total / duration;
    if (total == null && rate != null) total = Math.round(rate * duration);
  }
  return {rate,total};
}
function seconds(time) {
  return String(time || 0).split(':').reduce((total,n)=>60*total+number(n),0);
}
function timeText(t) {
  const s = Math.max(0, Math.floor(t));
  return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
}
function short(v) {
  if (v == null) return 'N/A';
  const n = Math.max(0, v);
  if (n < 999.5) return String(Math.round(n));
  const scale = n >= 999500000 ? 1e9 : n >= 999500 ? 1e6 : 1e3;
  return (n/scale).toFixed(n/scale < 10 ? 2 : 1) + ({1000:'K',1000000:'M',1000000000:'B'})[scale];
}
// Optional enriched MiniParse data. Never infer buff credit from job or raw DPS.
const adjusted=['rdps','ndps','adps'];
function adjustedRates(p,raw) {
  const rates={};
  const rate=value=>String(value).includes('%')?null:measurement(value);
  for(const key of adjusted) {
    const input=p[stats[key].label]??p[key]??p[key.toUpperCase()];
    rates[key]=rate(input);
  }
  const buffs=p.buffDPS;
  if(!buffs || raw==null) return rates;
  const received=rate(buffs.received),given=rate(buffs.given);
  const single=rate(buffs.singleTarget);
  if(received!=null && received<=raw) {
    rates.ndps??=raw-received;
    if(given!=null) rates.rdps??=raw-received+given;
  }
  if(single!=null && single<=raw && (received==null||single<=received)) rates.adps??=raw-single;
  return rates;
}
// CombatData includes allies of several kinds. PartyChanged is identity evidence,
// never a head count: some members might not have a row in this pull.
const combatJobs=new Set(('GLA PGL MRD LNC ARC CNJ THM ACN ROG PLD MNK WAR DRG BRD WHM BLM SMN SCH NIN MCH DRK AST SAM RDM BLU GNB DNC RPR SGE VPR PCT').split(' '));
function actorId(p) {
  const raw=p.actorID??p.actorId??p.ActorID??p.ActorId??p.combatantID??p.ID??p.id;
  const hex=typeof raw==='string' && /^(?:0x)?[0-9a-f]{8}$/i.test(raw) ?
    parseInt(raw,16) : Number(raw);
  return Number.isInteger(hex) && hex>0 && hex<=0xffffffff ? hex.toString(16) : '';
}
function entityHint(p) {
  const type=String(p.Type??p.type??p.ObjectKind??p.objectKind??p.actorType??p.ActorType??p.CombatantType??'').toLowerCase().replace(/[\s_-]/g,'');
  const yes=v=>/^(true|1)$/i.test(v);
  const owner=p.ownerId??p.OwnerID??p.ownerID??p.OwnerId;
  if([p.isNPC,p.IsNPC,p.isNpc,p.IsNpc,p.isPet,p.IsPet,p.isChocobo,p.IsChocobo,p.isCompanion,p.IsCompanion].some(yes) ||
     /^(false|0)$/i.test(p.isPlayer??p.IsPlayer) ||
     /^(2|3|9|npc|battlenpc|bnpc|eventnpc|monster|pet|companion|chocobo|summon)$/.test(type) ||
     (owner && !/^(?:0x)?(?:0+|e0000000|3758096384)$/i.test(owner))) return 'npc';
  const id=actorId(p);
  if(/^4[0-9a-f]{7}$/.test(id)) return 'npc';
  if(yes(p.isPlayer??p.IsPlayer) || /^(1|pc|player|playercharacter)$/.test(type) ||
     /^1[0-9a-f]{7}$/.test(id)) return 'player';
  return '';
}
function classify(p,context={}) {
  if(/^(?:LB|LMB|LIMIT ?BREAK)$/i.test(p.job) || /^limit break$/i.test(p.name)) return 'limit';
  if(p.hint==='npc' || /^(?:CHO|CHC|CHOCOBO|NPC|PET|COMPANION|SUMMON)$/.test(p.job)) return 'npc';
  if(p.hint==='player' || p.key==='YOU' || p.name==='YOU' || p.name===context.identity) return 'player';
  // A companion can inherit its owner's job in some MiniParse formats.
  if(/\((?:YOU|[^()]*\s+[^()]*)\)$/i.test(p.name) || /^chocobo(?:\s*\(.*\))?$/i.test(p.name)) return 'npc';
  const name=p.name.replace(/\s*(?:@[A-Za-z]+|\([A-Za-z]+\))$/,'').trim();
  const matches=(context.roster||[]).filter(m=>m?.name===name);
  if(matches.length===1) {
    const member=matches[0];
    const hint=entityHint(member);
    if(hint) return hint;
    if(Number(member.worldId)>0 || member.inParty===true) return 'player';
  }
  const hasWorld=p.world && !/^(?:0|65535|unknown|n\/a|-+)$/i.test(p.world);
  if(hasWorld || combatJobs.has(p.job) || /^(?:[1-7]|19|2\d|3\d|4[0-2])$/.test(p.job)) return 'player';
  return 'unknown';
}
function displayedRanking(fight,metric,hideNpcs=false) {
  const players=new Set();
  const rows=[];
  for(const p of fight.rows) {
    const kind=classify(p,fight.context);
    if(kind==='player') {
      const self=p.name==='YOU'||p.key==='YOU'||p.name===fight.context?.identity;
      const id=/^1[0-9a-f]{7}$/.test(p.actorId)?p.actorId:null;
      players.add(self?'self':id||'key:'+p.key);
    }
    if(hideNpcs && (kind==='npc'||kind==='unknown')) continue;
    rows.push(p);
  }
  // Recompute totals only when a contribution was actually removed.
  const ranked=ranking(rows.length===fight.rows.length?{...fight,rows}:{rows},metric);
  return {...ranked,playerCount:players.size,alliance:players.size>10};
}
function normalize(event) {
  const enc = event.Encounter || {};
  const duration = number(enc.DURATION) || seconds(enc.duration);
  const rows = Object.entries(event.Combatant || {}).filter(([,p])=>p && typeof p==='object').map(([key,p])=>{
    const damage = encounterStat(measurement(p.encdps) ?? measurement(p.ENCDPS), measurement(p.damage), duration);
    const healing = encounterStat(measurement(p.enchps) ?? measurement(p.ENCHPS), measurement(p.healed), duration);
    return {key, hint:entityHint(p), actorId:actorId(p), world:p.worldId || p.WorldID || p.WorldName || p.worldName || p.World || p.world, name:String(p.name || key), job:String(p.Job || p.job || '—').toUpperCase().trim(),
      ...adjustedRates(p,damage.rate),damage:damage.total, healing:healing.total, dps:damage.rate, hps:healing.rate,
      down:p.isDead!=null ? /^(true|1)$/i.test(String(p.isDead)) :
        number(p.MaxHP)>0 && parseNumber(p.CurrentHP)===0,
      taken:measurement(p.damagetaken), deaths:number(p.deaths), hits:number(p.hits),
      crit:p['crithit%'] ?? (number(p.hits) ? (100*number(p.crithits)/number(p.hits)).toFixed(1)+'%' : '—'),
      direct:p.DirectHitPct ?? p['DirectHit%'] ?? '—', maxhit:String(p.maxhit || '—'),
      active:number(p.dps || p.DPS), overheal:p['OverHealPct'] ?? '—'};
  });
  return {zone:String(enc.CurrentZoneName || ''),title:String(enc.title || enc.CurrentZoneName || 'Encounter'), duration, rows,
    active:String(event.isActive ?? true).toLowerCase()==='true',
    dps:number(enc.encdps || enc.ENCDPS), hps:number(enc.enchps || enc.ENCHPS),
    taken:number(enc.damagetaken)};
}
function ranking(fight, metric) {
  const totalKey = stats[metric].total;
  const rows = [...fight.rows].sort((a,b)=>
    (b[metric] ?? -1) - (a[metric] ?? -1) || a.key.localeCompare(b.key));
  const total = rows.reduce((sum,row)=>sum+(row[totalKey] ?? 0),0);
  const top = rows[0]?.[metric] || 1;
  const incomplete=stats[metric].adjusted && (!rows.length || rows.some(p=>p[metric]==null));
  return {value:incomplete?null:fight[metric] || rows.reduce((sum,row)=>sum+(row[metric] ?? 0),0),
    rows:rows.map(row=>({...row, share:incomplete?null:100*(row[totalKey] ?? 0)/(total||1), width:100*(row[metric] ?? 0)/top}))};
}
function enemy(target) {
  if (!target || (target.Type != null && Number(target.Type)!==2) || !number(target.MaxHP)) return null;
  const max = number(target.MaxHP);
  return {name:String(target.Name || 'Target'), hp:Math.min(max,Math.max(0,number(target.CurrentHP))), max};
}
// Keep an immutable snapshot of each finished pull. An ACT duration reset also ends a pull.
function session() {
  let current = null;
  const history = [];
  function finish() {
    if (!current || !current.active) return;
    current = {...current, active:false};
    history.unshift(current);
    history.splice(20);
  }
  return {
    history, get current(){return current},
    push(event,target,context={}) {
      const next=normalize(event);
      if (!next.rows.length) {
        if (!next.active) finish();
        return;
      }
      if (current?.active && next.active && next.duration < current.duration) finish();
      if (!next.active && current && !current.active) return;
      const previous = current?.active ? current : null;
      const series = previous?.series || new Map();
      for (const p of next.rows) {
        const values = series.get(p.key) || [];
        if (p.dps == null) continue;
        if (!previous || previous.duration !== next.duration || !values.length) values.push(p.dps);
        else values[values.length-1]=p.dps;
        if (values.length>90) values.shift();
        series.set(p.key,values);
      }
      // Counters can arrive late or disappear for a tick. Keep a per-pull high-water mark.
      const deathCounts=previous?.deathCounts || new Map();
      const losses=previous?.losses || [];
      for(const p of next.rows){
        const seen=deathCounts.get(p.key)||0;
        if(p.deaths>seen){
          losses.push({key:p.key,time:next.duration,count:p.deaths-seen});
          deathCounts.set(p.key,p.deaths);
        }
      }
      current = {...next,context,active:true,series,deathCounts,losses,target:target || (next.active ? null : previous?.target)};
      if (!next.active) finish();
    }
  };
}
if (typeof module !== 'undefined') module.exports={classify,displayedRanking,adjustedRates,number,seconds,normalize,ranking,session,enemy,timeText,short};
