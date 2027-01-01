const $ = id => document.getElementById(id);
const el = (tag,cls='',value='')=>{
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=value;
  return node;
};
// Preserve 0.4 preferences. Only declared settings are read or written.
const palettes={
  glacier:['#8ae3e3','#171e2c','#f5f8ff','#58b5e0'],
  rose:['#ffb5c9','#2b1929','#fff5fa','#e676a3'],
  amber:['#ffd287','#251f1c','#fff8eb','#dc9746']
};
const defaults={...studioDefaults,autoUpdates:pagesMode,releaseTrack:'beta',
  customTitle:'',movement:false,downed:false,peakFlash:false,economy:false,
  autoFade:false,idleTime:15,hoverAlpha:100,hideHead:false,hideClock:false,hideFoot:false,hideMetrics:false,
  cardMs:6200,countMs:1150,sprayMs:3000,
  myStat:false,myTrend:false,myGoal:false,goalRate:35000,myDelta:false,leaderGap:false,
  burstClock:false,paceCheck:false,roleLens:'all',deathLog:false,sessionStats:false,
  iconBorder:DEMO?'snow':'off',borderScope:'self',recordStyle:DEMO?'commendation':'classic',
  recordBorder:true,recordClear:false,personalTheme:DEMO?'frost':'standard',hideNpcs:false,celebrate:true,popVolume:35,metric:'dps',autoRanks:true,showRank:true,compact:false,private:false,target:true,opacity:95,size:15,enrage:0,
  showDps:true,showRdps:DEMO,showNdps:DEMO,showAdps:DEMO,compare:true,
  icons:true,highlight:true,summaryOn:true,numbers:'short',font:'system',scale:100,width:DEMO?480:900,
  gap:4,rowPad:4,rows:0,rounding:10,barOpacity:50,barMode:'job',border:true,motion:true,
  accent:'#8ae3e3',baseColor:'#171e2c',ink:'#f5f8ff',barColor:'#58b5e0'};
const storageKey='aetherglass-v1-'+(DEMO?'demo':'act');
let opts={...defaults};
function setting(id,value) {
  if(id==='jobTints'){
    opts.jobTints=Object.fromEntries(Object.entries(value||{}).filter(([k,v])=>
      Object.hasOwnProperty.call(colors,k) && typeof v==='string' && /^#[a-f0-9]{6}$/i.test(v)));
    return;
  }
  if(id==='customTitle'){opts.customTitle=typeof value==='string'?value.slice(0,32):'';return}
  if(id==='aliasText'){
    opts.aliasText=typeof value==='string'?value.slice(0,24):'';
    return;
  }
  const input=$(id);
  if(!input || !Object.prototype.hasOwnProperty.call(defaults,id)) return;
  if(id==='iconBorder'){
    if(typeof value==='string' && Object.prototype.hasOwnProperty.call(borders.names,value)) opts.iconBorder=value;
  } else if(id==='personalTheme'){
    if(typeof value==='string' && Object.prototype.hasOwnProperty.call(barThemes.names,value)) opts.personalTheme=value;
  } else if(input.type==='checkbox') opts[id]=value===true;
  else if(input.classList.contains('colorChip')) {
    if(/^#[a-f0-9]{6}$/i.test(value)) opts[id]=value;
  } else if(input.tagName==='SELECT') {
    if([...input.options].some(o=>o.value===String(value))) opts[id]=id==='size'?Number(value):value;
  } else if(Number.isFinite(Number(value))) {
    opts[id]=Math.max(Number(input.min),Math.min(Number(input.max),Math.floor(Number(value))));
  }
}
try {
  const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');
  for(const key of Object.keys(defaults)) if(key in saved) setting(key,saved[key]);
  if(Object.prototype.hasOwnProperty.call(stats,saved.metric)) opts.metric=saved.metric;
} catch {}
const damageMetrics=['dps',...adjusted];
const enabled=key=>!damageMetrics.includes(key)||opts['show'+key[0].toUpperCase()+key.slice(1)];
function format(v){
  if(opts.numbers==='full')return integer(v);
  if(v==null||opts.numbers==='short'||v<999.5)return short(v);
  const digits=opts.numbers==='whole'?0:2;
  const edge=1000-.5*10**-digits;
  const scale=v>=edge*1e6?1e9:v>=edge*1e3?1e6:1e3;
  return (v/scale).toFixed(digits)+({1000:'K',1000000:'M',1000000000:'B'})[scale];
}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',');
function paint(row,job) {
  const jobColor=opts.customJobs && opts.jobTints[job]?rgb(opts.jobTints[job]):colors[job]||'150,197,215';
  const role=['WAR','GNB','DRK','PLD'].includes(job)?'103,162,251':
    ['WHM','SGE','AST','SCH'].includes(job)?'107,223,151':'245,115,135';
  row.style.setProperty('--rgb',jobColor);
  row.style.setProperty('--bar',opts.barMode==='job'?jobColor:opts.barMode==='role'?role:rgb(opts.barColor));
}
function compareKeys(){
  return opts.compare && damageMetrics.includes(opts.metric)?
    damageMetrics.filter(key=>key!==opts.metric && enabled(key)):[];
}
const data=session();
let liveTarget=null, identity='', panel='', selection=null, pinned=null, folded=false, paused=false;
let link='Waiting', hint='Open this file in a MiniParse overlay.', lastUpdate=0;
// Resolve once per displayed pull, before filtering, so the badge, privacy
// setting and artwork always refer to the same character.
let localKey=null;
function personalKey(fight){
  if(!fight)return null;
  const name=fight.context.identity;
  const you=fight.rows.filter(p=>p.name==='YOU'||p.key==='YOU');
  const matches=you.length?you:fight.rows.filter(p=>name && [p.key,p.name].some(value=>
    value===name || value.replace(/\s*(?:@[A-Za-z]+|\([A-Za-z]+\))$/,'')===name));
  return matches.length===1?matches[0].key:null;
}
const isSelf=p=>p.key===localKey;
function playerName(p) {
  if(isSelf(p)) return p.name==='YOU' ? (pinned?.context.identity??identity)||'You' : p.name;
  return opts.private ? p.job : p.name;
}
const integer=v=>v==null?'N/A':Math.round(v).toLocaleString('en-US');
function summaryCell(label,value,style='') {
  const cell=el('span',style,label);
  cell.append(el('b','',value));
  $('summary').append(cell);
}
function renderTop(fight,ranked) {
  const target=opts.target && (fight?.active ? liveTarget : fight?.target);
  const title=target?.name || fight?.title || 'Aetherglass';
  $('title').textContent=opts.customTitle.trim()||title;
  $('title').title=target ? 'Selected enemy · '+title : title;
  $('timer').textContent=timeText(fight?.duration??0);
  $('hp').hidden=!target;
  if(target) {
    const pct=100*target.hp/target.max;
    $('hp').querySelector('i').style.width=pct+'%';
    $('hp').querySelector('b').textContent=pct.toFixed(1)+'%';
    $('hp').querySelector('span').textContent=short(target.hp)+' / '+short(target.max);
    $('hp').title='Selected enemy HP · '+integer(target.hp)+' / '+integer(target.max);
  }
  $('summary').replaceChildren();
  if (!fight) {
    if(folded) summaryCell('Aetherglass','—');
    return;
  }
  const self=ranked.rows.find(isSelf);
  if(folded) {
    summaryCell('',timeText(fight.duration));
    summaryCell('Me',self?format(self[opts.metric]):'—');
  } else {
    if(ranked.alliance) summaryCell('Alliance',ranked.playerCount,'allianceCount');
    else if(target && target.hp>0 && fight.active && fight.dps>0)
      summaryCell('Kill in ~',timeText(Math.ceil(target.hp/fight.dps)),'estimate');
    else summaryCell('Allies',ranked.rows.length);
    if(opts.enrage>0) summaryCell('Enrage',timeText(opts.enrage-fight.duration));
    else summaryCell('Deaths',ranked.rows.reduce((n,p)=>n+p.deaths,0));
  }
  summaryCell('Group '+stats[opts.metric].label,format(ranked.value));
}
// Share the available window between all tiles, even when the footer wraps,
// the record window reserves space, or the user limits the number of bars.
function fitAlliance() {
  const list=$('list'), n=list.childElementCount;
  if(!$('meter').classList.contains('alliance') || !n) return;
  const w=list.clientWidth,h=list.clientHeight;
  if(!w || !h) return;
  let best=-Infinity, cols=3;
  for(let c=2;c<=Math.min(n,8);c++) {
    const lines=Math.ceil(n/c);
    const ratio=(w/c)/(h/lines);
    const score=-Math.abs(Math.log(ratio/2.48))-.035*(c*lines-n);
    if(score>best) {best=score;cols=c}
  }
  const lines=Math.ceil(n/cols);
  const gap=Math.min(opts.gap*opts.scale/100,5,h/lines*.085);
  const width=(w-gap*(cols-1))/cols, height=(h-gap*(lines-1))/lines;
  const size=Math.min(opts.size*opts.scale/100,width/6.9,height/2.88);
  list.style.setProperty('--tileText',size+'px');
  list.style.setProperty('--tileGap',gap+'px');
  list.style.setProperty('--cols',cols);
  list.style.setProperty('--lines',lines);
  list.classList.toggle('tight',width<100 || height<33 || width<size*(opts.numbers==='full'?9.7:7.6));
}
new ResizeObserver(fitAlliance).observe($('list'));
const buttons=new Map();
const showArtwork=personalArtwork();
// Compare consecutive live ACT samples only. Equal values share a place.
let priorSample=null;
function places(rows){
  const result=new Map();
  let place=0,prev;
  rows.forEach((p,i)=>{
    const value=p[opts.metric];
    if(value==null)return;
    if(value!==prev)place=i+1;
    result.set(p.key,place);
    prev=value;
  });
  return result;
}
function maxHit(p){
  return parseNumber(p?.maxhit?.match(/([0-9][0-9,.]*)\s*$/)?.[1]);
}
function renderRows(rows,alliance,context) {
  const live=!pinned && data.current?.active;
  const track=live && (opts.movement||opts.peakFlash);
  const sample=track?{series:data.current.series,metric:opts.metric,filter:opts.hideNpcs,
    ranks:places(rows),peak:maxHit(rows.find(isSelf)),key:localKey}:null;
  const old=sample && priorSample?.series===sample.series && priorSample.metric===sample.metric &&
    priorSample.filter===sample.filter?priorSample:null;
  priorSample=sample;
  const compare=alliance?[]:compareKeys();
  const keys=new Set(rows.map(p=>p.key));
  for(const [key,entry] of buttons) if(!keys.has(key)) {
    entry.row.remove();
    buttons.delete(key);
  }
  rows.forEach((p,index)=>{
    let item=buttons.get(p.key);
    const decorate=opts.borderScope==='all'?classify(p,context)==='player':isSelf(p);
    const rim=opts.icons && decorate?opts.iconBorder:'off';
    if(!item) {
      const row=el('button','row'), fill=el('span','fill'), left=el('span','identity'), name=el('span','name');
      const who=el('span'), badge=el('em','','ME'), line=el('span','line'), score=el('span','score');
      const rank=el('span','rank'), value=el('span'), sub=el('span','sub');
      const signal=el('b','signal');
      name.append(signal,who,badge);
      left.append(name,line);
      score.append(value,sub);
      const strip=el('span','compare');
      row.append(fill,rank,borders.create(p.job,rim),left,score,strip);
      row.onclick=()=>{selection=p.key;openPanel('detail')};
      item={signal,row,strip,fill,rank,who,badge,line,value,sub,rim,job:p.job};
      buttons.set(p.key,item);
    }
    const {row,fill,rank,who,badge,line,value,sub}=item;
    if(item.job!==p.job || item.rim!==rim) {
      row.querySelector('.job').replaceWith(borders.create(p.job,rim));
      item.job=p.job;
      item.rim=rim;
    }
    paint(row,p.job);
    row.classList.toggle('mutedRole',opts.roleLens!=='all' && raidRole(p,context)!==opts.roleLens);
    row.classList.toggle('self',opts.highlight && isSelf(p));
    const strip=item.strip;
    strip.hidden=!compare.length;
    const signature=compare.join(',');
    if(strip.dataset.keys!==signature) {
      strip.dataset.keys=signature;
      strip.replaceChildren(...compare.map(key=>{
        const cell=el('span','',stats[key].label+' ');
        cell.append(el('b'));
        return cell;
      }));
    }
    compare.forEach((key,i)=>strip.children[i].lastChild.textContent=format(p[key]));
    fill.style.width=p.width+'%';
    rank.textContent=rankText(p);
    rank.classList.toggle('long',rank.textContent.length>=6);
    rank.title=boardLabel(p);
    rank.style.color=p.rank?parseColor(p.board.percentile):'';
    rank.style.fontSize=rank.textContent.length>7?(4.3/rank.textContent.length)+'em':'';
    rank.classList.toggle('missing',p.rank==null);
    const down=opts.downed && p.down && classify(p,context)==='player';
    row.classList.toggle('downNow',down);
    const delta=opts.movement && old ? old.ranks.get(p.key)-sample.ranks.get(p.key):0;
    const signal=item.signal;
    clearTimeout(item.signalTimer);
    signal.classList.toggle('up',!down && delta>0);
    signal.textContent=down?'☠':delta?(delta>0?'▲':'▼')+Math.abs(delta):'';
    signal.title=down?'Down':delta?'Change in encounter position':'';
    if(!down && delta)item.signalTimer=setTimeout(()=>signal.textContent='',2500);
    const peak=opts.peakFlash && old && isSelf(p) && old.key===localKey &&
      old.peak!=null && sample.peak>old.peak;
    row.classList.toggle('peakNow',!!peak);
    who.textContent=meterName(p,context);
    markBadge(badge,isSelf(p));
    line.replaceChildren(el('b','',p.job),document.createTextNode('  ·  '+(opts.metric==='taken'
      ? p.deaths+' death'+(p.deaths===1?'':'s') : opts.metric==='hps'
      ? 'Overheal '+p.overheal : 'Crit '+p.crit)));
    value.textContent=format(p[opts.metric]);
    const amount=p[stats[opts.metric].total];
    row.classList.toggle('wideScore',alliance && value.textContent.length>6);
    sub.textContent=amount==null?'':stats[opts.metric].adjusted?
      (p.share==null?stats[opts.metric].label:p.share.toFixed(1)+'%'):p.share.toFixed(1)+'% '+short(amount);
    row.title=(alliance?stats[opts.metric].label+' '+integer(p[opts.metric])+' · ':'')+(opts.showRank?boardLabel(p)+' · ':'')+meterName(p,context)+' · '+p.job+' · '+integer(amount)+' '+stats[opts.metric].title.toLowerCase();
    if($('list').children[index]!==row) $('list').insertBefore(row,$('list').children[index]||null);
  });
  const first=$('list').firstElementChild;
  $('list').style.maxHeight=!alliance && opts.rows && first?
    Math.ceil(first.getBoundingClientRect().height*opts.rows+(opts.rows-1)*opts.gap*opts.scale/100)+'px':'';
  if(alliance) {
    $('list').style.setProperty('--preferredRows',Math.min(8,Math.ceil(rows.length/3)));
    fitAlliance();
  }
}
function showDetail(fight,ranked) {
  const p=ranked.rows.find(p=>p.key===selection);
  if(!p){openPanel('');return}
  $('panelTitle').textContent=meterName(p,fight.context)+'  ·  '+p.job;
  const root=$('detail');
  root.replaceChildren();
  const values=fight.series.get(p.key) || [];
  if(values.length>1) {
    const graph=document.createElementNS('http://www.w3.org/2000/svg','svg');
    graph.setAttribute('class','chart');
    graph.setAttribute('viewBox','0 0 300 60');
    graph.setAttribute('preserveAspectRatio','none');
    const path=document.createElementNS(graph.namespaceURI,'polyline');
    const lo=Math.min(...values), hi=Math.max(...values);
    path.setAttribute('points',values.map((v,i)=>300*i/(values.length-1)+','+(hi===lo?30:54-48*(v-lo)/(hi-lo))).join(' '));
    path.setAttribute('fill','none');
    path.setAttribute('stroke','#87e6e4');
    path.setAttribute('stroke-width','2');
    graph.append(path);
    root.append(el('small','','Encounter DPS · Last '+values.length+' samples · '+integer(lo)+' – '+integer(hi)),graph);
  }
  for(const [key,value] of [
    ...(opts.showRank ? [['FFLogs rank · rDPS',rankDescription(p)]] : []),
    ['Damage / DPS',integer(p.damage)+' / '+integer(p.dps)],
    ...adjusted.filter(enabled).map(k=>[stats[k].label+(reportFor(fight)?.values.get(p.key)?.[k]!=null?' · FFLogs':''),integer(p[k])]),
    ['Active DPS (ACT)',p.active?integer(p.active):'—'],
    ['Critical / direct hits',p.crit+' / '+p.direct],
    ['Biggest hit',p.maxhit],['Healing / HPS',integer(p.healing)+' / '+integer(p.hps)],
    ['Overheal',p.overheal],['Damage taken',integer(p.taken)],['Deaths',p.deaths]
  ]) {
    const line=el('div','datum');
    line.append(el('span','',key),el('b','',value));
    if(key==='FFLogs rank · rDPS') line.lastChild.style.color=parseColor(p.board.percentile);
    root.append(line);
  }
}
function summaryText(fight) {
  const metric=opts.metric;
  const ranked=withPlaces(fight,metric);
  const label=stats[metric].label;
  const title=(DEMO?'[Demo] ':'')+fight.title+' · '+timeText(fight.duration)+' · Group '+label+' '+integer(ranked.value);
  return [title,...ranked.rows.map(p=>
    (opts.showRank?'FFLogs '+rankText(p)+'  ':'')+(opts.private&&!isSelf(p)?p.job:playerName(p)+' ('+p.job+')')+
      '  '+integer(p[metric])+(p[stats[metric].total]==null||p.share==null?'':'  '+p.share.toFixed(1)+'%'))].join('\n');
}
function showHistory() {
  $('panelTitle').textContent='Recent pulls';
  const root=$('history');
  root.replaceChildren();
  if(pinned || data.current) {
    const copy=el('button','copy','Copy '+(pinned?'selected':'current')+' '+stats[opts.metric].label+' summary');
    copy.onclick=async()=>{
      const value=summaryText(pinned || data.current);
      try {
        await navigator.clipboard.writeText(value);
        copy.textContent='Summary copied';
        setTimeout(()=>{if(copy.isConnected) copy.textContent='Copy summary'},1600);
      } catch {
        let box=root.querySelector('textarea');
        if(!box){
          box=el('textarea');
          box.readOnly=true;
          box.setAttribute('aria-label','Summary · press Ctrl+C to copy');
          copy.after(box);
        }
        copy.textContent='Select summary · press Ctrl+C to copy';
        box.value=value;
        box.select();
      }
    };
    root.append(copy);
  }
  raidHistory(root,pinned||data.current);
  root.append(el('small','','Completed encounters · Newest first · This session only'));
  if(!data.history.length) root.append(el('small','','Your first pull will appear here when combat ends.'));
  for(const fight of data.history) {
    const btn=el('button','past');
    btn.append(el('b','cut',fight.title),el('span','',timeText(fight.duration)+'  ·  '+short(displayedRanking(fight,'dps',opts.hideNpcs).value)+' DPS'));
    btn.onclick=()=>{pinned=fight;openPanel('')};
    root.append(btn);
  }
}
function openPanel(name) {
  if(panel==='settings') $('ffKey').value='';
  panel=name;
  if(hosted && name==='settings') refreshConnection();
  $('content').scrollTop=0;
  $('settings').scrollTop=0;
  $('meter').classList.toggle('editing',name==='settings');
  $('panel').hidden=!panel;
  $('list').hidden=!!panel;
  for(const id of ['detail','settings','history']) $(id).hidden=panel!==id;
  $('prefs').setAttribute('aria-pressed',panel==='settings');
  $('recent').setAttribute('aria-pressed',panel==='history');
  if(panel==='settings') $('panelTitle').textContent='Meter settings';
  if(panel==='history') showHistory();
  render();
}
function connectionStatus() {
  const current=data.current;
  const stale=current?.active && !DEMO && Date.now()-lastUpdate>6500;
  const state=pinned?'Replay':DEMO?(paused?'Paused':'Demo'):link==='Offline'?'Offline':
    stale?'Stale':current?.active?'Live':current?'Ended':link;
  $('status').textContent=state.toUpperCase();
  $('status').classList.toggle('warn',['Offline','Paused','Stale','Waiting'].includes(state));
  $('status').title=stale?'No combat update for over 6 seconds':DEMO?'Simulated combat':hint;
}
function render() {
  updateNotice();
  const fight=pinned || data.current;
  const meter=$('meter');
  const view=!panel && !pinned;
  meter.classList.toggle('liveView',view);
  meter.classList.toggle('idleFade',view && opts.autoFade && !fight?.active);
  meter.classList.toggle('hideFoot',view && opts.hideFoot);
  if(!view || folded)priorSample=null;
  localKey=personalKey(fight);
  const ranked=fight && withPlaces(fight,opts.metric);
  if(panel==='settings' && !$('logs').hidden) boardSettings(fight);
  if(panel==='settings' && !$('appearance').hidden) {
    $('settings').style.setProperty('--tabsHeight',$('tabs').offsetHeight+'px');
    $('settings').style.setProperty('--previewHeight',$('sample').offsetHeight+'px');
  }
  const imported=reportFor(fight);
  const alliance=!!ranked?.alliance && !panel && !folded;
  $('meter').classList.toggle('alliance',alliance);
  $('list').setAttribute('aria-label',(alliance?'Alliance · '+ranked.playerCount+' players · ':'')+stats[opts.metric].label+' rankings');
  const need=[opts.metric,...(alliance?[]:compareKeys())].filter(k=>stats[k].adjusted);
  const missing=need.some(key=>!ranked?.rows.some(p=>p[key]!=null));
  $('source').hidden=!!panel||!fight||!need.length||DEMO||(!missing&&!imported?.count);
  $('source').textContent=imported?.count?'FFLogs · Fight '+imported.fight+' · '+imported.count+' imported values':
    fight?.active?'Missing buff data · See FFLogs settings':'Missing adjusted data · Load a public FFLogs fight';
  connectionStatus();
  renderTop(fight,ranked);
  raidHud(fight,ranked);
  $('empty').hidden=!!fight || !!panel;
  $('wait').textContent=link==='Waiting'?'Waiting for ACT':link==='Offline'?'Connection lost':'Waiting for combat';
  $('help').textContent=hint;
  $('demoLink').hidden=DEMO || link!=='Waiting';
  $('return').hidden=!pinned;
  $('demoRoster').hidden=!DEMO||!!pinned||!!panel||folded;
  $('demoRoster').disabled=!data.current?.active;
  $('finishDemo').disabled=!!pinned || !data.current?.active;
  if(panel==='detail' && fight) showDetail(fight,ranked);
  else if(!panel && !folded) renderRows(ranked?.rows||[],alliance,fight?.context);
  const sample=panel==='settings' && !$('appearance').hidden;
  const fill=sample?$('sample').querySelector('.fill'):
    !panel && !folded && ranked?buttons.get(localKey)?.fill:null;
  const visibleFill=sample || alliance || parseFloat(fill?.style.width)>0;
  showArtwork(fill,opts.personalTheme,opts.motion && !opts.economy && opts.barOpacity>0 && visibleFill);
}
for(const [id,label] of Object.entries(barThemes.names)){
  const choice=el('button','themeChoice');
  choice.dataset.theme=id;
  const swatch=el('canvas');
  swatch.width=240;swatch.height=56;
  swatch.setAttribute('aria-hidden','true');
  if(id!=='standard')barThemes.draw(swatch,id,1550);
  choice.append(swatch,el('span','',label));
  choice.onclick=()=>{setting('personalTheme',id);applySettings()};
  $('personalTheme').append(choice);
}
for(const [id,label] of Object.entries(borders.names)){
  const choice=el('button','rimChoice');
  choice.dataset.rim=id;
  choice.append(borders.create('DRG',id));
  choice.append(el('span','',label));
  choice.onclick=()=>{setting('iconBorder',id);applySettings()};
  $('borderGallery').append(choice);
}
function preview() {
  for(const button of $('iconBorder').querySelectorAll('button'))
    button.setAttribute('aria-pressed',button.dataset.rim===opts.iconBorder);
  $('borderScope').disabled=opts.iconBorder==='off';
  $('iconsHint').hidden=opts.icons;
  $('classicOptions').hidden=opts.recordStyle!=='classic';
  const box=$('sample');
  for(const button of $('personalTheme').children)
    button.setAttribute('aria-pressed',button.dataset.theme===opts.personalTheme);
  const row=el('div','row');
  const bar=el('span','fill');
  bar.style.width='80%';
  const studio=$('studio').open, job=studio?$('mixJob').value:'DRG';
  paint(row,job);
  const info=el('span','');
  const name=el('span','name');
  name.append(el('span','',studio?opts.aliasText.trim()||'Your character':opts.personalTheme==='standard'?'Sample player':'Your character'));
  if(studio){
    const badge=el('em');
    markBadge(badge,true);
    name.append(badge);
  }
  info.append(name,el('span','line',job+'  ·  Crit 34%'));
  const score=el('span','score',format(36490));
  score.append(el('span','sub','18.3%'));
  row.append(bar,borders.create(job,opts.iconBorder),info,score);
  box.replaceChildren(row);
}
function applySettings(sync=false) {
  if(!enabled(opts.metric)) opts.metric=Object.keys(stats).find(enabled);
  const meter=$('meter');
  const scale=opts.scale/100;
  document.documentElement.style.fontSize=15*scale+'px';
  for(const [key,value] of Object.entries({
    hoverAlpha:opts.hoverAlpha/100,idleTime:opts.idleTime+"s",opacity:opts.opacity/100,base:rgb(opts.baseColor),ice:opts.accent,ink:opts.ink,
    radius:opts.rounding+'px',barAlpha:opts.barOpacity/100,gap:opts.gap*scale+'px',
    pad:opts.rowPad*scale+'px',width:opts.width+'px',text:opts.size*scale+'px',
    typeface:{system:'"Segoe UI",system-ui,sans-serif',sans:'Arial,sans-serif',mono:'Consolas,monospace'}[opts.font]
  })) meter.style.setProperty('--'+key,value);
  for(const [name,flag] of Object.entries({compact:opts.compact,noIcons:!opts.icons,noMotion:!opts.motion||opts.economy,
    hideHead:opts.hideHead,hideClock:opts.hideClock,hideMetrics:opts.hideMetrics,
    noBorder:!opts.border,noSummary:!opts.summaryOn})) meter.classList.toggle(name,flag);
  $('list').classList.toggle('ranked',opts.showRank);
  for(const btn of $('metrics').children) {
    btn.hidden=!enabled(btn.dataset.metric);
    btn.setAttribute('aria-pressed',btn.dataset.metric===opts.metric);
  }
  meter.classList.toggle('extended',Object.keys(stats).filter(enabled).length>3);
  for(const out of $('settings').querySelectorAll('output')) {
    const id=out.getAttribute('for');
    showRangeValue(out,id,opts[id]);
  }
  if(sync) for(const key of Object.keys(defaults)) {
    const input=$(key);
    if(!input) continue;
    if(key==='personalTheme'||key==='iconBorder')continue;
    if(input.type==='checkbox') input.checked=opts[key];
    else input.value=key==='enrage'&&!opts[key]?'':opts[key];
  }
  syncUpdates();
  syncStudio();
  records.settings();
  preview();
  try{localStorage.setItem(storageKey,JSON.stringify(opts))}catch{}
  render();
}
function selectTab(tab) {
  $('ffKey').value='';
  for(const item of $('tabs').children){
    const active=item===tab;
    item.setAttribute('aria-selected',active);
    item.tabIndex=active?0:-1;
    $(item.getAttribute('aria-controls')).hidden=!active;
  }
  $('content').scrollTop=0;
  $('settings').scrollTop=0;
  if(tab===$('logsTab')&&hosted) refreshConnection();
  render();
}
for(const tab of $('tabs').children) {
  tab.onclick=()=>selectTab(tab);
  tab.onkeydown=e=>{
    const tabs=[...$('tabs').children];
    const i=tabs.indexOf(tab);
    const indices={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
    if(!Object.prototype.hasOwnProperty.call(indices,e.key)) return;
    e.preventDefault();
    const next=tabs[indices[e.key]];
    selectTab(next);
    next.focus();
  };
}
for(const btn of $('metrics').children) btn.onclick=()=>{
  opts.metric=btn.dataset.metric;
  openPanel('');
  applySettings();
};
function showRangeValue(out,id,value){
  out.textContent=id==='rows'&&!value?'All':value+out.dataset.unit;
}
// Leave native thumb tracking alone. Rescaling its parent mid-gesture
// changes the mapping from pointer coordinates to values.
let rangeDrag=null;
$('settings').addEventListener('pointerdown',e=>{
  if(e.button!==0 || !e.isPrimary || e.target.type!=='range')return;
  rangeDrag={node:e.target,pointer:e.pointerId};
});
function finishRange(e){
  if(!rangeDrag || (e.type!=='blur' && e.pointerId!==rangeDrag.pointer))return;
  const {node}=rangeDrag;
  rangeDrag=null;
  if(e.type==='pointercancel'){
    node.value=opts[node.id];
    showRangeValue(node.previousElementSibling,node.id,node.valueAsNumber);
    return;
  }
  if(node.valueAsNumber===opts[node.id])return;
  const scroller=$('settings'),top=node.getBoundingClientRect().top;
  setting(node.id,node.value);
  applySettings();
  // Keep the adjusted control in view after scale or wrapping changes.
  scroller.scrollTop+=node.getBoundingClientRect().top-top;
}
window.addEventListener('pointerup',finishRange,true);
window.addEventListener('pointercancel',finishRange,true);
window.addEventListener('blur',finishRange);
$('settings').oninput=e=>{
  const node=e.target;
  if(!Object.prototype.hasOwnProperty.call(defaults,node.id)) return;
  if(rangeDrag?.node===node){
    showRangeValue(node.previousElementSibling,node.id,node.valueAsNumber);
    return;
  }
  setting(node.id,node.type==='checkbox'?node.checked:node.value);
  if(node.id==='barColor') $('barMode').value=opts.barMode='solid';
  applySettings();
};
for(const btn of $('palettes').children) btn.onclick=()=>{
  [opts.accent,opts.baseColor,opts.ink,opts.barColor]=palettes[btn.dataset.palette];
  applySettings(true);
};
$('sourceHelp').textContent=DEMO?'Simulated buff contributions. Choose a metric on the meter to sort.':
  'Live adjusted metrics need an enriched feed. For a finished pull, import a public fight in FFLogs. Missing values show N/A.';
$('source').onclick=()=>{openPanel('settings');selectTab($('logsTab'))};
window.addEventListener('resize',()=>render());
$('goalRate').onchange=()=>applySettings(true);
$('enrage').onchange=()=>applySettings(true);
$('defaults').onclick=()=>{opts={...defaults};
  $('meter').style.removeProperty('--frameHeight');
  try{localStorage.removeItem(storageKey+'-height')}catch{}
  $('resetSound').click();applySettings(true)};
$('return').onclick=()=>{pinned=null;openPanel('')};
$('back').append(icon('back'));
$('back').onclick=()=>openPanel('');
$('prefs').append(icon('settings'));
$('recent').append(icon('history'));
$('prefs').onclick=()=>openPanel(panel==='settings'?'':'settings');
$('recent').onclick=()=>openPanel(panel==='history'?'':'history');
$('fold').append(icon('up'));
$('fold').onclick=()=>{
  folded=!folded;
  if(folded && panel) openPanel('');
  $('meter').classList.toggle('folded',folded);
  $('fold').replaceChildren(icon(folded?'down':'up'));
  $('fold').title=folded?'Expand':'Collapse';
  $('fold').setAttribute('aria-label',$('fold').title);
  render();
};
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape') return;
  if(!$('celebration').hidden) records.dismiss();
  else if(folded) $('fold').click();
  else if(panel) openPanel('');
  else if(pinned) $('return').click();
});
function receive(event) {
  if(!event) return;
  switch(event.type) {
    case 'PartyChanged':
      roster=Array.isArray(event.party)?event.party:[];
      if(data.current?.active) data.current.context.roster=roster;
      break;
    case 'ChangeZone':
      zone=event.zoneName||'';
      zoneId=Number(event.zoneID??event.zoneId)||0;
      liveTarget=null;
      break;
    case 'ChangePrimaryPlayer':
      identity=event.charName||'';
      homeRetry=0;
      primaryId=event.charID??event.charId??0;
      homeWorld=event.worldId||event.worldID||null;
      if(data.current?.active) Object.assign(data.current.context,{identity,primaryId,homeWorld});
      break;
    case 'EnmityTargetData':
      liveTarget=enemy(event.Target);
      if(!pinned && data.current?.active && !folded && (opts.target||opts.paceCheck)){
        const ranked=displayedRanking(withRates(data.current),opts.metric,opts.hideNpcs);
        renderTop(data.current,ranked);
        if(opts.paceCheck) raidHud(data.current,ranked);
      }
      return;
    case 'CombatData': {
      const before=data.history[0];
      const last=data.current;
      data.push(event,liveTarget,{identity,roster,zone,zoneId,primaryId,homeWorld});
      records.observe(last,data.current,event);
      lastUpdate=Date.now();
      if(panel==='history' && (before!==data.history[0] || (data.current && !$('history').querySelector('.copy')))) showHistory();
      break;
    }
    default: return;
  }
  if(!pinned) render();
}
windowControls();
setupStudio();
setupUpdates();
records.setup();
applySettings(true);
setupConnection();

;(()=>{
  const frame=$('meter'), grip=el('button','resizeGrip',''), menu=el('div','choices',''), tip=el('div','hintBox','');
  grip.setAttribute('aria-label','Drag to resize. Double-click to fit the window.');
  menu.hidden=tip.hidden=true;
  tip.setAttribute('role','tooltip');
  frame.append(grip);
  document.body.append(menu,tip);
  const key=storageKey+'-height';
  function height(h){
    frame.style.setProperty('--frameHeight',h?h+'px':'100vh');
    try{localStorage.setItem(key,String(h))}catch{}
  }
  try{const h=Number(localStorage.getItem(key));if(h>=300)height(h)}catch{}
  function resize(w,h,scale){
    opts.width=Math.min(900,Math.max(300,Math.round(w/10)*10));
    opts.scale=Math.min(145,Math.max(75,Math.round(scale/5)*5));
    height(h===0?0:Math.max(300,Math.round(h)));
    applySettings(true);
  }
  // OverlayPlugin can consume the outer corner itself. Follow its viewport
  // during a native resize, using the starting scale to avoid rounding drift.
  let start,settle,previousWidth=innerWidth;
  window.addEventListener('resize',()=>{
    if(!DEMO && window.OverlayPluginApi && !frame.classList.contains('fixed') && previousWidth>0 && innerWidth>0 && innerHeight>0){
      start ||= {width:previousWidth,scale:opts.scale};
      resize(innerWidth,0,start.scale*innerWidth/start.width);
      clearTimeout(settle);
      settle=setTimeout(()=>start=null,350);
    }
    previousWidth=innerWidth;
  });
  grip.onpointerdown=e=>{
    if(e.button!==0)return;
    const {width,height}=frame.getBoundingClientRect(), scale=opts.scale;
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove=m=>{
      if(!grip.hasPointerCapture(m.pointerId))return;
      const w=Math.min(innerWidth,width+(m.clientX-e.clientX)*(DEMO&&!frame.style.left?2:1));
      resize(w,Math.min(innerHeight,height+m.clientY-e.clientY),scale*w/width);
    };
    grip.onlostpointercapture=()=>grip.onpointermove=null;
  };
  grip.ondblclick=()=>resize(defaults.width,0,100);
  grip.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    resize(frame.offsetWidth+dx*20,frame.offsetHeight+20*((e.key==='ArrowDown')-(e.key==='ArrowUp')),opts.scale+5*dx);
  };

  // Render choices inside the overlay. CEF popup windows can lose focus on repaint.
  let owner;
  function close(){
    if(owner)owner.setAttribute('aria-expanded','false');
    owner=null;
    menu.hidden=true;
    menu.replaceChildren();
  }
  function open(input){
    close();
    tip.hidden=true;
    input.focus({preventScroll:true});
    owner=input;
    input.setAttribute('aria-expanded','true');
    const bounds=frame.getBoundingClientRect(), r=input.getBoundingClientRect();
    const width=Math.min(310,bounds.width-12);
    const below=bounds.bottom-r.bottom, above=r.top-bounds.top;
    Object.assign(menu.style,{width:width+'px',left:Math.max(bounds.left+5,r.right-width)+'px',
      maxHeight:Math.min(270,Math.max(above,below)-4)+'px'});
    menu.dataset.scroll=String($('settings').scrollTop);
    let current;
    for(const option of input.options){
      if(option.hidden)continue;
      const b=el('button','',option.text);
      b.disabled=option.disabled;
      if(option.selected){b.setAttribute('aria-pressed','true');current=b}
      b.onclick=()=>{
        if(input.disabled||option.disabled||!input.contains(option)){close();return}
        const changed=!option.selected;
        option.selected=true;
        close();
        input.focus({preventScroll:true});
        if(changed)for(const name of ['input','change'])input.dispatchEvent(new Event(name,{bubbles:true}));
      };
      menu.append(b);
    }
    menu.hidden=false;
    menu.style.top=(below>=above?r.bottom+1:r.top-menu.offsetHeight-1)+'px';
    const selected=current&&!current.disabled?current:menu.querySelector(':enabled');
    selected?.focus({preventScroll:true});
    menu.scrollTop=selected?selected.offsetTop-menu.clientHeight/2:0;
  }
  for(const input of frame.querySelectorAll('select')){
    input.setAttribute('aria-expanded','false');
    input.addEventListener('mousedown',e=>{
      if(e.button===0){e.preventDefault();owner===input?close():open(input)}
    });
    input.addEventListener('keydown',e=>{
      if(['Enter',' ','ArrowDown','ArrowUp','F4'].includes(e.key)){e.preventDefault();open(input)}
    });
  }
  document.addEventListener('pointerdown',e=>{
    tip.hidden=true;
    if(owner&&!menu.contains(e.target)&&owner!==e.target)close();
  },true);
  document.addEventListener('keydown',e=>{
    if(!owner)return;
    if(['Escape','Tab'].includes(e.key)){
      owner.focus({preventScroll:true});close();
      if(e.key==='Escape'){e.stopPropagation();e.preventDefault()}
    }else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
      e.preventDefault();
      const items=[...menu.querySelectorAll(':enabled')],i=items.indexOf(document.activeElement);
      const n=e.key==='Home'?0:e.key==='End'?items.length-1:i+(e.key==='ArrowUp'?-1:1);
      items[n]?.focus();
    }
  },true);
  window.addEventListener('blur',close);
  window.addEventListener('resize',close);
  $('settings').addEventListener('scroll',()=>{tip.hidden=true;if(owner&&(!owner.getClientRects().length||Number(menu.dataset.scroll)!==$('settings').scrollTop))close()});
  const hints={
    pass:'Pass clicks to the game. Hold Ctrl+Shift to interact.',
    lock:'Keep the meter in place and disable resizing.',
    recent:'Review completed pulls and copy summaries.',
    prefs:'Change combat, appearance and update settings.',
    finishDemo:'End this simulated pull.',pause:'Pause or resume the demo.',
    fold:'Collapse or expand the meter.'
  };
  const metrics={dps:'Damage per second',rdps:'Raid contribution DPS',ndps:'DPS without external buffs',adps:'DPS without selected single-target buffs',hps:'Healing per second',taken:'Damage taken'};
  for(const b of frame.querySelectorAll('button')){
    function show(){
      if(owner||b.disabled)return;
      const active=b.getAttribute('aria-pressed')==='true';
      const msg=active&&b.id==='lock'?'Unlock moving and resizing.':active&&b.id==='pass'?'Restore mouse clicks.':
        hints[b.id]||metrics[b.dataset.metric]||b.title||b.getAttribute('aria-label');
      if(!msg)return;
      tip.textContent=msg;
      tip.hidden=false;
      const r=b.getBoundingClientRect();
      tip.style.left=Math.max(2,Math.min(r.right-tip.offsetWidth,innerWidth-tip.offsetWidth-2))+'px';
      tip.style.top=(r.top>tip.offsetHeight+5?r.top-tip.offsetHeight-4:r.bottom+3)+'px';
    }
    b.addEventListener('mouseenter',show);
    b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))show()});
    for(const name of ['mouseleave','blur','click'])b.addEventListener(name,()=>tip.hidden=true);
  }
})();

;
// Keep color selection in the overlay's document. Only Apply changes preferences.
(function setupColorEditor(){
  const dialog=$('colorEditor'),hex=$('colorHex'),apply=$('colorApply');
  const sliders=[...dialog.querySelectorAll('input[type=range]')];
  let active;
  function previewColor(value){
    const digits=value.trim().replace(/^#/,'');
    const valid=/^[0-9a-f]{6}$/i.test(digits);
    apply.disabled=!valid;
    hex.setAttribute('aria-invalid',String(!valid));
    if(!valid)return;
    $('colorPreview').style.backgroundColor='#'+digits;
    sliders.forEach((slider,i)=>{
      const channel=parseInt(digits.slice(i*2,i*2+2),16);
      if(slider.valueAsNumber!==channel)slider.value=channel;
      slider.nextElementSibling.textContent=slider.value;
    });
  }
  function choose(value){
    hex.value=value;
    previewColor(value);
  }
  for(const chip of document.querySelectorAll('.colorChip')) chip.onclick=()=>{
    active=chip;
    $('colorHeading').textContent=chip.getAttribute('aria-label');
    choose(chip.value);
    const rect=$('meter').getBoundingClientRect();
    Object.assign(dialog.style,{left:rect.left+'px',top:rect.top+'px',
      right:(innerWidth-rect.right)+'px',bottom:(innerHeight-rect.bottom)+'px',
      maxWidth:rect.width+'px',maxHeight:rect.height+'px'});
    dialog.showModal();
    hex.focus();
    hex.select();
  };
  for(const value of ['#ffffff','#abb5c6','#171e2c','#000000','#ff7282','#ffb462',
      '#ffda91','#90e5a7','#8ae3e3','#58b5e0','#bd99ff','#ffb5c9']){
    const sample=document.createElement('button');
    sample.style.backgroundColor=value;
    sample.setAttribute('aria-label',value);
    sample.onclick=()=>choose(value);
    $('colorSamples').append(sample);
  }
  for(const slider of sliders)slider.oninput=()=>choose('#'+sliders.map(
    node=>Number(node.value).toString(16).padStart(2,'0')).join(''));
  hex.oninput=()=>previewColor(hex.value);
  hex.onkeydown=e=>{if(e.key==='Enter')apply.click()};
  dialog.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation()};
  $('colorCancel').onclick=()=>dialog.close();
  apply.onclick=()=>{
    active.value='#'+hex.value.trim().replace(/^#/,'').toLowerCase();
    dialog.close();
    active.dispatchEvent(new Event('input',{bubbles:true}));
  };
  window.addEventListener('resize',()=>{if(dialog.open)dialog.close()});
})();
