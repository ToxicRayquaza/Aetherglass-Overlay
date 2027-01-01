const studioDefaults={
  aliasText:'',myMark:'ME',nameStyle:'full',customJobs:false,jobTints:{},
  barSurface:'plain',barOrigin:'left',panelArt:'plain',titleTrim:'classic',partyPalette:'original'
};
function celebrationColors(key,accent){
  const sets={
    original:['#ffca65','#fff1b8','#fc83b7','#72ede1','#b498ff','#8cc6ff'],
    winter:['#ffffff','#cef9ff','#6ebaff','#e4eaff','#6be1ed'],
    bloom:['#ff81ac','#ffdbea','#fff9d6','#db89ff','#ffafba'],
    sun:['#fff3be','#ffcd52','#ff8b45','#e25761','#ffdda3'],
    night:['#996bff','#fa80dc','#67daff','#637bff','#ffefb8'],
    match:[accent,'#ffffff',accent,'#ffe9b9',accent]
  };
  return sets[key]||sets.original;
}
function studioName(name){
  const words=name.trim().replace(/\s*(?:@[A-Za-z]+|\([A-Za-z]+\))$/,'').split(/\s+/);
  const initial=w=>Array.from(w)[0]+'.';
  if(opts.nameStyle==='first') return words[0];
  if(opts.nameStyle==='brief' && words.length>1) return words[0]+' '+initial(words[1]);
  if(opts.nameStyle==='initials') return words.filter(Boolean).map(initial).join(' ');
  return name;
}
function meterName(p,context){
  if(isSelf(p)) return opts.aliasText.trim()||playerName(p);
  if(opts.private||opts.nameStyle==='job') return p.job;
  return classify(p,context)==='player'?studioName(p.name):p.name;
}
function markBadge(badge,self){
  badge.hidden=!self||opts.myMark==='none';
  badge.textContent=({star:'✦',moon:'☾',heart:'♥',crown:'♛'})[opts.myMark]||'ME';
}
function syncStudio(){
  const meter=$('meter');
  for(const key of ['barSurface','barOrigin','panelArt','titleTrim']) meter.dataset[key]=opts[key];
  const job=$('mixJob').value;
  $('mixTint').value=opts.jobTints[job]||'#'+colors[job].split(',').map(n=>Number(n).toString(16).padStart(2,'0')).join('');
  for(const chip of document.querySelectorAll('.colorChip')) chip.style.backgroundColor=chip.value;
  $('resetTint').disabled=!opts.jobTints[job];
  $('swatches').replaceChildren(...celebrationColors(opts.partyPalette,opts.accent).map(color=>{
    const chip=el('i');chip.style.background=color;return chip;
  }));
}
function setupStudio(){
  const mixer=$('mixJob');
  for(const job of Object.keys(colors).sort()) mixer.add(new Option(job,job));
  mixer.value='DRG';
  mixer.onchange=()=>{syncStudio();preview();render()};
  $('studio').ontoggle=()=>{preview();render()};
  $('mixTint').oninput=e=>{
    opts.jobTints={...opts.jobTints,[mixer.value]:e.target.value};
    opts.customJobs=$('customJobs').checked=true;
    applySettings();
  };
  $('resetTint').onclick=()=>{
    const next={...opts.jobTints};delete next[mixer.value];opts.jobTints=next;applySettings();
  };
  // Only visual settings may travel with a look.
  const keys=[...Object.keys(studioDefaults),'personalTheme','iconBorder','borderScope','compact','opacity',
    'size','font','scale','width','gap','rowPad','rows','rounding','barOpacity','barMode','border',
    'accent','baseColor','ink','barColor','recordStyle','recordBorder','recordClear'];
  const starters=[
    {accent:'#96eaff',baseColor:'#101833',personalTheme:'stars',iconBorder:'orbit',myMark:'moon',
      panelArt:'stars',barSurface:'prism',barOrigin:'right',titleTrim:'astral',partyPalette:'night'},
    {accent:'#ffda91',baseColor:'#281c27',personalTheme:'fire',iconBorder:'solar',myMark:'crown',
      panelArt:'weave',barSurface:'segments',barOrigin:'middle',titleTrim:'royal',partyPalette:'sun'},
    {accent:'#ffc1d9',baseColor:'#30192f',personalTheme:'sakura',iconBorder:'rose',myMark:'heart',
      panelArt:'aurora',barSurface:'silk',barOrigin:'left',titleTrim:'minimal',partyPalette:'bloom'}
  ];
  [...$('starterLooks').children].forEach((button,i)=>button.onclick=()=>{
    Object.assign(opts,starters[i],{barMode:'job',customJobs:false,ink:'#f5f8ff',borderScope:'self'});
    applySettings(true);
    pending='';
    note.textContent=button.textContent+' applied. Saved slots unchanged.';
  });
  const slots=$('lookSlot'), title=$('lookTitle'), note=$('lookNote');
  const key=i=>storageKey+'-look-'+i;
  function read(i){
    try{
      const item=JSON.parse(localStorage.getItem(key(i)));
      if(typeof item?.name==='string' && item.values && typeof item.values==='object')return item;
    }catch{}
    return null;
  }
  let pending='';
  function refresh(message='Appearance only. Saved locally on this device.'){
    const i=slots.selectedIndex<0?0:slots.selectedIndex;
    slots.replaceChildren(...[0,1,2].map(j=>new Option((j+1)+' · '+(read(j)?.name||'Empty'),j)));
    slots.selectedIndex=i;
    const item=read(i);
    title.value=item?.name||'';
    $('loadLook').disabled=$('clearLook').disabled=!item;
    note.textContent=message;pending='';
  }
  slots.onchange=()=>refresh();
  title.oninput=()=>{pending=''};
  function confirmChange(action){
    if(pending===action)return true;
    pending=action;
    note.textContent='Click '+action+' again to confirm for slot '+(slots.selectedIndex+1)+'.';
    return false;
  }
  $('saveLook').onclick=()=>{
    if(read(slots.value)&&!confirmChange('Save'))return;
    const name=title.value.trim()||'Look '+(slots.selectedIndex+1);
    const values=Object.fromEntries(keys.map(k=>[k,opts[k]]));
    try{localStorage.setItem(key(slots.value),JSON.stringify({name,values}));refresh('Saved · '+name)}
    catch{note.textContent='Local storage unavailable. Look could not be saved.'}
  };
  $('loadLook').onclick=()=>{
    const item=read(slots.value);
    if(!item)return refresh('Look unavailable.');
    for(const k of keys) if(Object.hasOwnProperty.call(item.values,k))setting(k,item.values[k]);
    applySettings(true);refresh('Loaded · '+item.name);
  };
  $('clearLook').onclick=()=>{
    if(!confirmChange('Delete'))return;
    try{localStorage.removeItem(key(slots.value));refresh('Slot cleared. Current appearance kept.')}
    catch{note.textContent='Unable to delete saved look.'}
  };
  refresh();
}
