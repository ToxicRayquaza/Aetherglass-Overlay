const pagesMode=!DEMO && location.origin==='https://toxicrayquaza.github.io' &&
  location.pathname.startsWith('/Aetherglass-Overlay/versions/');
const pairedMode=pagesMode||(!DEMO&&location.origin==='http://127.0.0.1:17362'&&new URLSearchParams(location.search).get('pair')==='1');
let pairing='';
const hosted=pagesMode || !DEMO && location.protocol==='http:' && location.hostname==='127.0.0.1';
let roster=[],zone='',zoneId=0,primaryId=0,homeWorld=null;
const placements=new Map(), pullLinks=new WeakMap(),links=new Map();
try {
  for(const [key,choice] of JSON.parse(localStorage.getItem('aetherglass-links')||'[]')) links.set(key,choice);
} catch {}
function encounterKey(fight) {
  const title=fight.title.trim(), area=fight.zone||fight.context.zone;
  // A generic ACT title can cover distinct bosses, even inside a single duty.
  if(!title || /^(encounter|all)$/i.test(title) || title===area) return null;
  return JSON.stringify(fight.context.zoneId?[area,title,fight.context.zoneId]:[area,title]);
}
function linked(fight) {
  const key=encounterKey(fight);
  if(!key)return pullLinks.get(fight.series);
  if(links.has(key))return links.get(key);
  // Preserve older links except where the same place and boss have shared modes.
  const [area,title,id]=JSON.parse(key);
  if(links.size===0)return;
  if(id && id!==1140 && !extremeTrials.has(id) && ![...extremeTrials.values()].some(pair=>pair.map(dutyText).includes(baseDuty(area))))
    return links.get(JSON.stringify([area,title]));
}
// ACT territory IDs distinguish duties that share a place name. FFLogs IDs
// always come from the connected catalog, never from FFXIV territory IDs.
const extremeTrials=new Map([
  [1072,["Storm's Crown","Barbariccia"]],[1096,['Mount Ordeals','Rubicante']],
  [1141,['Voidcast Dais','Golbez']],[1169,['Abyssal Fracture','Zeromus']],
  [1196,['Worqor Lar Dor','Valigarmanda']],[1201,['Everkeep','Zoraal Ja']],
  [1271,['Recollection','Zelenia']],[1308,['Hell on Rails','Doomtrain']],
  [858,['Dancing Plague','Titania']],[848,['Crown of the Immaculate','Innocence']],
  [912,['Cinder Drift','Ruby Weapon']],[935,['Castrum Marinum','Emerald Weapon']],
  [951,['Cloud Deck','Diamond Weapon']],[758,['Jade Stoa','Byakko']],
  [811,["Hells' Kier",'Suzaku']],[825,['Wreath of Snakes','Seiryu']]
]);
const dutyText=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/^the /,'');
const tierOf=s=>s.match(/\b(extreme|savage|ultimate|unreal|normal|ex)\b/)?.[1]?.replace(/^ex$/,'extreme');
const baseDuty=s=>dutyText(s).replace(/ (extreme|savage|ultimate|unreal|normal|ex)$/,'');
const skippedRanks=new WeakSet();
const detectedRanks=new WeakMap();
function detectRank(fight,rates=false) {
  if(!catalog || (!rates && (!opts.autoRanks || !opts.showRank)) || skippedRanks.has(fight.series))return null;
  const {zoneId,zone:area}=fight.context;
  const duty=dutyText(fight.zone||area);
  const trial=extremeTrials.get(zoneId);
  const labels=[duty,dutyText(area),dutyText(fight.title)];
  if(zoneId===1140)return null;
  const alias=trial||[...extremeTrials.values()].find(([title])=>
    labels.some(s=>tierOf(s)==='extreme' && baseDuty(s)===dutyText(title)));
  const tier=alias?'extreme':labels.map(tierOf).find(Boolean);
  const names=new Set((alias?alias:[fight.zone,area,fight.title,fight.target?.name]).map(baseDuty)
    .filter(n=>n && !['all','target','encounter','unknown'].includes(n)));
  const signature=JSON.stringify([zoneId,tier,...names]);
  const last=detectedRanks.get(fight.series);
  if(last?.catalog===catalog && signature===last.signature)return last.choice;
  let matches=catalog.filter(c=>{
    if(!names.has(baseDuty(c.encounter)))return false;
    const kind=tierOf(dutyText(c.encounter))||tierOf(dutyText(c.group))||tierOf(dutyText(c.level));
    if(!tier)return (!kind||kind==='normal') && ![...extremeTrials.values()].some(pair=>pair.map(dutyText).includes(baseDuty(c.encounter)));
    return tier===kind;
  });
  const choice=matches.length===1?matches[0]:null;
  detectedRanks.set(fight.series,{signature,catalog,choice});
  return choice;
}
const rankChoice=fight=>linked(fight)||detectRank(fight);
function setLinkForPull(choice) {
  const fight=pinned||data.current;
  if(!fight) return;
  const key=encounterKey(fight);
  if(key) {
    if(choice) links.set(key,choice);
    else if(links.has(key))links.delete(key);
    else links.delete(JSON.stringify(JSON.parse(key).slice(0,2)));
    try {localStorage.setItem('aetherglass-links',JSON.stringify([...links]))} catch {}
  } else {
    if(choice) pullLinks.set(fight.series,choice);
    else pullLinks.delete(fight.series);
  }
  if(choice) skippedRanks.delete(fight.series);
  else skippedRanks.add(fight.series);
  pickerFor=null;
  automatic.delete(fight);
  suppressed.delete(fight);
  clearReport(fight);
  if(fight===data.current || (key && data.current && key===encounterKey(data.current))) records.refresh();
  render();
}
function actor(fight,p) {
  if(classify(p,fight.context)!=='player') return null;
  const raw=p.name==='YOU' ? fight.context.identity : p.name;
  const parts=String(raw||'').trim().match(/^([^@()]+?)(?:\s*@\s*([A-Za-z]+)|\s*\(([A-Za-z]+)\))?$/);
  if(!parts) return null;
  const name=parts[1].trim(),suffix=parts[2]||parts[3];
  if(!/^[\p{L}'-]{1,20} [\p{L}'-]{1,20}$/u.test(name) || !Object.hasOwnProperty.call(colors,p.job)) return null;
  const valid=w=>w && !/^(0|65535|unknown|n\/a|-)$/i.test(w);
  const self=p.key===personalKey(fight);
  let world=valid(p.world)?p.world:suffix;
  if(!world && self)world=fight.context.homeWorld;
  if(!world) {
    const people=fight.context.roster.filter(m=>m?.name===name || (self && m?.name==='YOU'));
    const own=self && fight.context.primaryId && people.find(m=>actorId(m)===actorId({id:fight.context.primaryId}));
    const member=own||(people.length===1?people[0]:null);
    world=member?.worldId||member?.worldID||member?.WorldID||member?.worldName;
  }
  return valid(world) ? {name,world,job:p.job} : null;
}
let homeRetry=0;
function resolveHome(fight){
  const api=window.OverlayPluginApi;
  if(!api?.ready || !identity || homeWorld || connection.mode==='none' ||
     !(opts.showRank && rankChoice(fight) || wantsRates() && rateChoice(fight)) || Date.now()<homeRetry)return;
  const row=fight.rows.find(p=>p.key===personalKey(fight));
  if(!row || actor(fight,row))return;
  const name=identity,id=primaryId;
  homeRetry=Date.now()+15000;
  try{
    api.callHandler(JSON.stringify({call:'getCombatants',names:[name],props:['ID','Name','WorldID']}),raw=>{
      if(name!==identity || id!==primaryId)return;
      try{
        const result=typeof raw==='string'?JSON.parse(raw):raw;
        const matches=result.combatants.filter(c=>c.Name===name && (!id||actorId(c)===actorId({id})));
        if(matches.length!==1 || !(matches[0].WorldID>0 && matches[0].WorldID<65535))return;
        homeWorld=matches[0].WorldID;
        if(data.current?.active)data.current.context.homeWorld=homeWorld;
        render();
      }catch{}
    });
  }catch{}
}
// IndexedDB holds a non-exportable signing key. Temporary bearer tokens stay in memory.
function deviceStore(value){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('ag-fflogs-device',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('devices');
    open.onerror=open.onblocked=()=>reject(Error());
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('devices','readwrite'),store=tx.objectStore('devices');
      const op=value===undefined?store.get('meter'):value?store.put(value,'meter'):store.delete('meter');
      tx.oncomplete=()=>{db.close();resolve(op.result)};
      tx.onabort=()=>{db.close();reject(Error())};
    };
  });
}
let device=null,busyDevice=false,renewAt=0;
const encodeBytes=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
function deviceUI(message){
  $('devicePanel').hidden=!device;
  $('deviceRow').style.display='flex';
  const active=!!pairing&&renewAt!==Infinity;
  $('pairEntry').hidden=!!device&&active;
  light('deviceLight',active,active?'Trusted':pairing?'Manual session':device?'Saved · offline':'Unpaired');
  $('resumeDevice').checked=!!device?.auto;
  $('deviceState').textContent=message;
}
async function resumePair(force=false){
  if(!device||busyDevice||(!force&&!device.auto))return;
  busyDevice=true;
  const saved=device;
  try{
    const key=saved.key;
    const {nonce}=await localRequest('challenge',{key},'');
    const signature=encodeBytes(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},
      saved.privateKey,new TextEncoder().encode('Aetherglass:'+nonce)));
    const {token}=await localRequest('session',{key,nonce,signature},'');
    if(saved!==device)return;
    pairing=token;renewAt=Date.now()+12*60000;
    deviceUI('Trusted meter · Session active');
  }catch{
    if(device===saved&&Date.now()>=renewAt+180000)pairing='';
    if(device===saved)deviceUI('Cannot reconnect. Check the helper or pair again.');
  }finally{busyDevice=false}
}
async function setupDevice(){
  try{device=await deviceStore()}catch{}
  deviceUI(device?'Remembered on this device':'Manual pairing available');
  $('resumeNow').onclick=async()=>{await resumePair(true);await refreshConnection()};
  $('resumeDevice').onchange=async e=>{
    if(!device)return;
    const prior=device.auto;
    device.auto=e.target.checked;
    try{await deviceStore(device)}catch{device.auto=prior;deviceUI('Could not save preference.')}
  };
  $('forgetDevice').onclick=async()=>{
    if(checking||busyDevice){deviceUI('Please wait for the current check.');return}
    try{await deviceStore(null)}catch{deviceUI('Could not remove key. Revoke in Windows.');return}
    $('trustDevice').checked=false;
    device=null;pairing='';++syncId;setConnection({mode:'none'});
    deviceUI('Forgot this key. Revoke active sessions in Windows.');
  };
  if(device?.auto)refreshConnection();
}
async function localRequest(route,body,token=pairing) {
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),route==='connection'?2500:45000);
  try {
    if(pairedMode&&!token&&!['challenge','session'].includes(route))throw Error('Pair first');
    const headers={'Content-Type':'application/json'};
    if(pairedMode&&!pagesMode)headers['X-AG-Preview']='1';
    if(pairedMode&&token)headers['X-AG-Pair']=token;
    const response=await fetch((pagesMode?'http://127.0.0.1:17362':'')+'/'+route,{
      method:'POST',headers,credentials:'omit',referrerPolicy:'no-referrer',
      body:JSON.stringify(body),redirect:'error',signal:ctrl.signal});
    const payload=await response.json();
    if(pairedMode&&response.status===403&&token===pairing&&route==='connection'){
      pairing='';deviceUI('Session expired. Reconnect or pair again.');
    }
    if(!response.ok) throw Object.assign(Error('FFLogs unavailable'),{reason:payload.reason});
    return payload;
  } finally {clearTimeout(timer)}
}
let connection={mode:'none'},checking=false,syncId=0;
function light(id,ok,text){
  const el=$(id);
  el.dataset.ok=ok?'yes':'no';
  if(el.textContent!==text)el.textContent=text;
}
function apiLight(ok){
  light('apiLight',ok,ok?'Connected · '+connection.mode.toUpperCase():'Not connected');
}
function setConnection(status) {
  const online=typeof status.version==='string' && ['none','v2'].includes(status.mode);
  light('helperLight',online,online?'Connected':'Not connected');
  if(!online)status={mode:'none'};
  if(status.version===connection.version && status.mode===connection.mode) return;
  connection=status;
  apiLight(false);
  $('verifyHint').textContent=!online?'Start the helper to use FFLogs. The meter still works offline.':
    status.mode==='none'?'Helper connected. Open Aetherglass Helper.':'';
  placements.clear();
  reports=new WeakMap();
  automatic=new WeakMap();
  records.refresh();
  catalog=pickerFor=null;
  retryAfter=0;
  loading=false;
  render();
}
async function verifyLogs(){
  if(checking || !hosted)return;
  checking=true;
  ++syncId;
  $('verifyLogs').disabled=true;
  const hint=$('verifyHint');
  hint.textContent='Checking helper…';
  try{
    const state=await localRequest('connection',{});
    setConnection(state);
    if(connection.mode==='none'){
      hint.textContent='Open Aetherglass Helper with your client credentials.';
      return;
    }
    hint.textContent='Testing FFLogs…';
    let verified=await localRequest('verify',{}).catch(async error=>{
      if(error.reason!=='busy')throw error;
      await new Promise(r=>setTimeout(r,1800));
      return localRequest('verify',{});
    });
    if(verified.mode!=='v2'||!verified.version)throw Error();
    setConnection(verified);
    apiLight(true);
    hint.textContent='Encounter list verified at '+new Date().toLocaleTimeString()+'.';
  }catch(error){
    await localRequest('connection',{}).then(setConnection,()=>setConnection({mode:'none'}));
    apiLight(false);
    hint.textContent=!connection.version&&pairedMode?'Check pairing code, helper and local network permission.':!connection.version?'Helper offline. Start it and test again.':
      failures[error.reason]||'Test failed. Check your credentials and restart the latest helper.';
  }finally{
    checking=false;
    $('verifyLogs').disabled=false;
  }
}
async function refreshConnection() {
  if(pairedMode&&device?.auto&&(!pairing||Date.now()>renewAt)&&!busyDevice)await resumePair();
  if(pairedMode&&(!pairing||busyDevice)){
    if(!pairing&&!busyDevice&&connection.version)setConnection({mode:'none'});
    return;
  }
  if(checking) return;
  const id=++syncId;
  try {
    const state=await localRequest('connection',{});
    if(id!==syncId)return;
    const changed=connection.version!==state.version;
    setConnection(state);
    if(changed && connection.mode!=='none')await verifyLogs();
  } catch {
    if(id!==syncId) return;
    setConnection({mode:'none'});
    if(pairedMode){pairing='';deviceUI('Helper offline. Reopen it to reconnect.');}
    $('verifyHint').textContent='Helper offline. Start it and test again.';
  }
}
const failures={
  limited:'FFLogs rate limit reached. Try again in a minute.',
  service:'FFLogs returned an unexpected response. Try again later.',
  catalog:'FFLogs returned no usable encounters. Try again later.',
  network:'Could not reach FFLogs. Check your connection and retry.',
  busy:'Another test is in progress. Try again shortly.'
};
function setupConnection() {
  if(!hosted){
    $('verifyLogs').disabled=true;
    $('verifyHint').textContent=DEMO?'Demo only. Use the live meter to test FFLogs.':'File mode. Use the helper URL below for FFLogs.';
    return;
  }
  if(pairedMode){
    $('pairBox').hidden=false;
    setupDevice();
    const field=$('pairCode'), paste=$('pastePair'), status=$('pasteStatus');
    const validCode=code=>/^[a-zA-Z0-9_-]{16}$/.test(code);
    field.oninput=()=>{status.textContent=''};
    paste.onclick=async()=>{
      paste.disabled=$('pairButton').disabled=true;
      field.readOnly=true;
      try{
        const code=(await navigator.clipboard.readText()).trim();
        if(validCode(code)){
          field.value=code;
          status.textContent='Code pasted. Select Pair and test.';
        }else{
          status.textContent='Copy just the 16-character helper code and try again.';
        }
      }catch{
        status.textContent='Clipboard unavailable. Press Ctrl+V or type the code.';
        field.focus();
        field.select();
      }finally{
        field.readOnly=false;
        paste.disabled=$('pairButton').disabled=false;
      }
    };
    $('pairButton').onclick=async()=>{
      status.textContent='';
      if(busyDevice||checking){status.textContent='Please wait for the current check.';return}
      const code=$('pairCode').value.trim();
      $('pairCode').value='';
      if(!validCode(code)){
        $('verifyHint').textContent='Enter the 16-character code from the helper window.';
        return;
      }
      if(busyDevice)return;
      if($('trustDevice').checked){
        busyDevice=true;
        $('pairButton').disabled=paste.disabled=true;
        deviceUI('Confirm this pairing in Aetherglass Helper…');
        try{
          const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
          const key=encodeBytes(await crypto.subtle.exportKey('spki',keys.publicKey));
          const {token}=await localRequest('enroll',{key},code);
          const saved={key,privateKey:keys.privateKey,auto:true};
          await deviceStore(saved);
          device=saved;pairing=token;renewAt=Date.now()+12*60000;
          deviceUI('Trusted meter · Session active');
        }catch{deviceUI('Pairing not saved. Check the code and desktop approval, or uncheck Remember for manual pairing.');return}
        finally{busyDevice=false;$('pairButton').disabled=paste.disabled=false}
      }else{pairing=code;renewAt=Infinity;deviceUI('Manual session · Valid until reload or helper restart')}
      verifyLogs();
    };
    $('verifyHint').textContent='Pair to enable optional FFLogs lookups.';
  }
  $('verifyLogs').onclick=verifyLogs;
  setInterval(refreshConnection,10000);
  refreshConnection();
  window.addEventListener('focus',refreshConnection);
}
function place(fight,p) {
  if(!opts.showRank) return {};
  if(DEMO) return demoPlace(fight,p);
  if(!hosted || connection.mode==='none') return {};
  const choice=rankChoice(fight);
  if(!choice) return {};
  const player=actor(fight,p);
  if(!player) return {missing:true};
  const request={...player,boss:choice.boss,difficulty:choice.difficulty,zone:choice.zone};
  const key=JSON.stringify(request);
  const cached=placements.get(key);
  if(cached && cached.expires>Date.now()) return cached;
  const item={pending:true,expires:Date.now()+900000};
  placements.set(key,item);
  if(placements.size>512) placements.delete(placements.keys().next().value);
  localRequest('rank',request).then(result=>{
    item.rank=Number.isSafeInteger(result.rank)&&result.rank>0?result.rank:null;
    item.percentile=item.rank?parsePercent(result.percentile):null;
    item.missing=result.unknownWorld;
  }).catch(()=>{
    item.error=true;
    item.expires=Date.now()+60000;
  }).finally(()=>{
    item.pending=false;
    render();
  });
  return item;
}
function withPlaces(fight,metric) {
  if(hosted && (opts.autoRanks && opts.showRank || wantsRates()) && connection.mode!=='none' &&
     !catalog && !loading && Date.now()>=retryAfter)loadCatalog();
  if(hosted && fight.active && fight===data.current)resolveHome(fight);
  checkRates(fight);
  const ranked=displayedRanking(withRates(fight),metric,opts.hideNpcs);
  for(const p of ranked.rows) {
    p.board=place(fight,p);
    p.rank=p.board.rank ?? null;
  }
  return ranked;
}
const rankText=p=>p.rank==null?'N/A':'#'+p.rank;
function rankDescription(p) {
  return rankText(p)+(p.rank && p.board.percentile!=null?' · '+p.board.percentile+'%':'');
}
function boardLabel(p) {
  if(DEMO) return 'Simulated FFLogs rDPS · '+rankDescription(p);
  if(!hosted) return 'FFLogs · Start the local helper';
  if(connection.mode==='none') return 'FFLogs · Set up a key in Settings';
  if(!rankChoice(pinned||data.current)) return 'FFLogs · Link this fight in Settings';
  if(p.board.missing) return 'FFLogs · Missing character, home world or job';
  if(p.board.pending) return 'FFLogs · Checking public rank';
  if(p.board.error) return 'FFLogs · Service unavailable';
  return 'FFLogs · '+p.job+' rDPS · '+rankDescription(p);
}
let catalog=null,pickerFor=null,loading=false,retryAfter=0;
async function loadCatalog() {
  const session=connection;
  loading=true;
  try {
    const zones=await localRequest('catalog',{});
    if(session!==connection) return;
    const choices=[];
    for(const z of zones.filter(Boolean).sort((a,b)=>b.id-a.id)) {
      const levels=z.difficulties?.filter(d=>d?.id>0)||[];
      if(!levels.length) levels.push({id:null,name:'Highest'});
      for(const e of z.encounters||[]) if(e?.id) for(const d of levels) {
        choices.push({encounter:e.name,group:z.name,level:d.name,zone:z.id,boss:e.id,difficulty:d.id,label:z.name+' · '+e.name+' ('+d.name+')'});
      }
    }
    if(!choices.length) throw Error('Empty catalog');
    catalog=choices;
  } catch {if(session===connection) retryAfter=Date.now()+30000}
  finally {if(session===connection){loading=false;render()}}
}
function boardSettings(fight) {
  $('ffBox').hidden=false;
  $('ffState').hidden=false;
  reportControls(fight);
  $('ffControls').hidden=true;
  const state=$('ffState');
  if(DEMO) {state.textContent='Simulated FFLogs rDPS places for each job. N/A means no public rank.';return}
  if(!hosted) {state.textContent='Open Aetherglass Helper and open http://127.0.0.1:17362/Aetherglass.html.';return}
  if(connection.mode==='none') {state.textContent='';return}
  if(!fight) {state.textContent='Start a pull to detect the encounter.';return}
  if(!catalog) {
    if(!loading && Date.now()>=retryAfter) loadCatalog();
    state.textContent=loading?'Loading FFLogs encounters…':'FFLogs unavailable. Check the helper and credentials, then reopen Settings in 30 seconds.';
    return;
  }
  $('ffControls').hidden=false;
  const choice=linked(fight),key=encounterKey(fight);
  const detected=detectRank(fight) || (wantsRates()?rateChoice(fight):null);
  state.textContent=choice?'Linked · rDPS · '+choice.label:detected?(opts.showRank && opts.autoRanks?'Auto rank · rDPS · ':'Auto metrics · ')+detected.label:
    'Choose the FFLogs fight and difficulty if no unique match is available.';
  if((choice||detected) && opts.showRank){
    const me=fight.rows.find(p=>p.key===personalKey(fight));
    const info=me && place(fight,me);
    state.textContent+=' · '+(!info||info.missing?'Waiting for character, job or home world':
      info.pending?'Checking your rank…':info.error?'Rank request failed':info.rank?'Your place #'+info.rank:'No public place returned for your job');
  }
  $('ffClear').textContent=choice?'Unlink':'Skip auto rank for this pull';
  $('ffFight').textContent=fight.title+' · '+(key?'Saved for this ACT title and zone':'This pull only');
  const picker=$('ffBoss');
  if(pickerFor!==(key||fight.series)) {
    pickerFor=key||fight.series;
    const search=$('ffSearch');
    search.value='';
    function populate() {
      const terms=search.value.trim().toLowerCase().split(/\s+/);
      picker.replaceChildren(new Option('Select encounter…',''));
      catalog.forEach((c,i)=>{
        if(terms.every(term=>c.label.toLowerCase().includes(term))) picker.add(new Option(c.label,String(i)));
      });
      if(!search.value && choice) {
        const index=catalog.findIndex(c=>(!choice.zone||c.zone===choice.zone) && c.boss===choice.boss && c.difficulty===choice.difficulty);
        if(index>=0) picker.value=String(index);
      }
      if(picker.length===2) picker.selectedIndex=1;
      if(picker.length===1) picker.options[0].text='No matching encounter';
      $('ffLink').disabled=!picker.value;
    }
    populate();
    search.oninput=populate;
    picker.onchange=()=>{$('ffLink').disabled=!picker.value};
    $('ffLink').onclick=()=>{if(picker.value) setLinkForPull(catalog[Number(picker.value)])};
    $('ffClear').onclick=()=>setLinkForPull(null);
  }
  $('ffLink').disabled=!picker.value;
  $('ffClear').disabled=!choice&&!detected;
}

let reports=new WeakMap(),inputFight=null;
function reportFor(fight) {
  const report=reports.get(fight);
  return report && report.choice===rateChoice(fight)?report:null;
}
function withRates(fight) {
  const report=reportFor(fight);
  if(!report?.count || report.busy) return fight;
  return {...fight,rows:fight.rows.map(p=>({...p,...report.values.get(p.key)}))};
}
function clearReport(fight) {
  reports.delete(fight);
  $('reportUrl').value='';
}
function reportControls(fight) {
  const available=hosted && connection.mode!=='none' && !!fight && !!rateChoice(fight);
  $('importBox').hidden=!available;
  if(!available) return;
  if(inputFight!==fight.series) {
    inputFight=fight.series;
    $('reportUrl').value='';
  }
  const report=reportFor(fight);
  $('reportUrl').disabled=$('loadRates').disabled=!!fight.active||!!report?.busy;
  $('clearRates').disabled=!report;
  $('importStatus').textContent=fight.active?'Wait for the pull to end or open a replay.':
    report?.message||rateStatus(fight)||'Choose the exact fight for this pull. Results stay in this session.';
  $('clearRates').onclick=()=>{suppressed.add(fight);automatic.delete(fight);clearReport(fight);if(fight===data.current) records.refresh();render()};
  $('loadRates').onclick=()=>loadRates(fight);
}
function fightRef(text) {
  try {
    const url=new URL(text.trim());
    if(url.protocol!=='https:'||!/(^|\.)fflogs\.com$/i.test(url.hostname)) return null;
    const code=url.pathname.match(/^\/reports\/([a-zA-Z0-9]{8,32})\/?$/)?.[1];
    const fight=Number(url.searchParams.get('fight')||new URLSearchParams(url.hash.slice(1)).get('fight'));
    if(code && Number.isSafeInteger(fight) && fight>0) return {code,fight};
  } catch {}
  return null;
}
async function loadRates(fight) {
  const ref=fightRef($('reportUrl').value);
  const choice=rateChoice(fight);
  if(fight.active||!choice||!hosted||reportFor(fight)?.busy) return;
  if(!ref) {
    $('reportUrl').setCustomValidity('Use an FFLogs report URL with a numeric fight ID.');
    $('reportUrl').reportValidity();
    $('reportUrl').oninput=()=>$('reportUrl').setCustomValidity('');
    return;
  }
  const report={choice,...ref,values:new Map(),message:'Loading public parses…',busy:true,count:0};
  automatic.delete(fight);
  reports.set(fight,report);
  if(fight===data.current) records.refresh();
  render();
  const errors=await fillRates(fight,report,adjusted,()=>reportFor(fight)===report);
  if(reportFor(fight)!==report) return;
  report.busy=false;
  if(fight===data.current) records.refresh();
  report.message=report.count?'Fight '+ref.fight+' · '+report.count+' values loaded for '+
    [...report.values.values()].filter(v=>Object.keys(v).length).length+' players.':
    errors?'Could not load parses. Check the helper and FFLogs connection.':
    'No match. Check the report, job, home world, difficulty and fight length.';
  if(report.count && !adjusted.some(enabled)) report.message+=' Enable adjusted metrics on the Combat tab.';
  render();
}

async function fillRates(fight,report,keys,valid) {
  const {choice,code,fight:id}=report,ref={code,fight:id};
  const work=[];
  for(const p of fight.rows) {
    const player=actor(fight,p);
    if(!player) continue;
    const values={};
    report.values.set(p.key,values);
    for(const metric of keys) if(!report.auto || p[metric]==null) work.push(async()=>{
      const response=await localRequest('parse',{...player,...ref,seconds:Math.round(fight.duration),
        boss:choice.boss,difficulty:choice.difficulty,zone:choice.zone,metric});
      if(Number.isFinite(response.value)&&response.value>=0) {
        values[metric]=response.value;
        report.count++;
      }
    });
  }
  let errors=0;
  async function worker() {
    while(work.length && valid()) {
      const next=work.shift();
      try {await next()} catch {errors++}
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  return errors;
}

const pullStarts=new WeakMap(),suppressed=new WeakSet();
let automatic=new WeakMap();
const wantsRates=()=>opts.autoRates && adjusted.some(enabled);
const rateChoice=fight=>linked(fight) || detectRank(fight,true);
function observeRates(last,fight,event){
  if(!fight || DEMO)return;
  if(fight.active && last?.series!==fight.series)
    pullStarts.set(fight.series,Math.round(Date.now()-fight.duration*1000));
  if(!fight.active && last?.active && (String(event.isActive).toLowerCase()!=='false' ||
     [event,event.Encounter||{}].some(e=>[e.kill,e.isKill].some(v=>String(v)==='false') ||
       String(e.wipe)==='true'))) suppressed.add(fight);
}
function rateStatus(fight){
  if(!fight || !wantsRates())return '';
  if(!hosted || connection.mode==='none')return 'Adjusted DPS · Connect FFLogs';
  if(!rateChoice(fight))return catalog?'Adjusted DPS · Link the encounter in FFLogs':'Checking FFLogs encounters…';
  if(fight.active)return 'FFLogs · Auto-check after combat and public upload';
  if(suppressed.has(fight) || !pullStarts.has(fight.series))return 'No automatic match for this pull';
  return automatic.get(fight)?.message || 'Check character, home world, job and difficulty';
}
function checkRates(fight){
  if(!hosted || connection.mode==='none' || fight.active || suppressed.has(fight))return;
  if(!wantsRates()){automatic.delete(fight);return}
  const existing=reportFor(fight);
  if(existing && !existing.auto)return;
  const start=pullStarts.get(fight.series),seconds=Math.round(fight.duration);
  const choice=rateChoice(fight);
  if(!start || !(seconds>0) || !choice?.difficulty)return;
  const self=fight.rows.find(p=>p.key===personalKey(fight));
  const player=self && actor(fight,self);
  if(!player)return;
  const keys=adjusted.filter(k=>enabled(k) && fight.rows.some(p=>p[k]==null && actor(fight,p)));
  if(!keys.length)return;
  const prior=automatic.get(fight),signature=keys.join();
  if(prior?.choice===choice && prior.signature===signature)return;
  const state={choice,signature,message:'Checking for a public upload…'};
  automatic.set(fight,state);
  const valid=()=>automatic.get(fight)===state && wantsRates() &&
    keys.every(enabled) && rateChoice(fight)===choice &&
    (fight===data.current || data.history.includes(fight));
  const delays=[9000,20000,30000,60000,60000];
  async function attempt(){
    if(!valid()){
      if(automatic.get(fight)===state)automatic.delete(fight);
      return;
    }
    try{
      const {match,ambiguous}=await localRequest('personal-best',{...player,start,seconds,
        boss:choice.boss,zone:choice.zone,difficulty:choice.difficulty,discover:true});
      if(!valid())return;
      if(ambiguous){
        state.message='Multiple FFLogs matches · Choose the report manually';
        render();
        return;
      }
      if(match){
        const report={choice,...match,auto:true,values:new Map(),count:0};
        state.message='Loading adjusted DPS…';
        render();
        const errors=await fillRates(fight,report,keys,valid);
        if(!valid())return;
        if(report.count){
          report.message='Auto · Fight '+match.fight+' · '+report.count+' adjusted values loaded';
          reports.set(fight,report);
          if(fight===data.current && linked(fight))records.refresh();
          render();
          return;
        }
        state.message=errors?'FFLogs request failed':'No matching public values';
      }else state.message='Waiting for public FFLogs upload';
    }catch{state.message='FFLogs unavailable'}
    if(!valid())return;
    if(delays.length){
      state.message+=' · Retrying';
      setTimeout(attempt,delays.shift());
    }else state.message+=' · Try manual import';
    render();
  }
  attempt();
}
