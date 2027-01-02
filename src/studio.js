const studioDefaults={
  tintTitle:false,headerTint:'#ffdae3',photoStrength:45,aliasText:'',myMark:'ME',nameStyle:'full',customJobs:false,jobTints:{},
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
  badge.classList.toggle('flake',self&&opts.myMark==='snowflake');
  badge.hidden=!self||opts.myMark==='none';
  badge.textContent=({snowflake:'❄',star:'✦',moon:'☾',heart:'♥',crown:'♛'})[opts.myMark]||'ME';
  if(badge.classList.contains('flake')){
    badge.innerHTML='<svg viewBox="0 0 20 20" aria-label="Snowflake" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round">'+
      [0,60,120].map(angle=>'<path transform="rotate('+angle+' 10 10)" d="M10 1V19M7 3L10 6L13 3M7 17L10 14L13 17"/>').join('')+'</svg>';
  }
}
function syncStudio(){
  const meter=$('meter');
  for(const key of ['barSurface','barOrigin','panelArt','titleTrim']) meter.dataset[key]=opts[key];
  meter.style.setProperty('--photo-strength',opts.photoStrength/100);
  $('title').style.color=opts.tintTitle?opts.headerTint:'';
  $('trimReset').disabled=!opts.tintTitle;
  $('headerTint').value=opts.tintTitle?opts.headerTint:({minimal:opts.ink,astral:opts.accent,royal:'#ffeab5'}[opts.titleTrim]||'#ffdae3');
  const job=$('mixJob').value;
  $('mixTint').value=opts.jobTints[job]||'#'+colors[job].split(',').map(n=>Number(n).toString(16).padStart(2,'0')).join('');
  for(const chip of document.querySelectorAll('.colorChip')) chip.style.backgroundColor=chip.value;
  $('resetTint').disabled=!opts.jobTints[job];
  $('swatches').replaceChildren(...celebrationColors(opts.partyPalette,opts.accent).map(color=>{
    const chip=el('i');chip.style.background=color;return chip;
  }));
}
function setupStudio(){
  setupBackdrop();
  $('trimReset').onclick=()=>{opts.tintTitle=false;applySettings(true)};
  const mixer=$('mixJob');
  for(const job of Object.keys(colors).sort()) mixer.add(new Option(job,job));
  mixer.value='DRG';
  mixer.onchange=()=>{syncStudio();preview();render()};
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
    'size','font','scale','gap','rowPad','fitBars','fitMode','barCap','rows','rounding','barOpacity','barMode','border',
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
    Object.assign(opts,starters[i],{tintTitle:false,barMode:'job',customJobs:false,ink:'#f5f8ff',borderScope:'self'});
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

function setupBackdrop(){
  const input=$('photoFile'),pick=$('pickPhoto'),remove=$('removePhoto'),note=$('photoNote');
  let current='';
  function storePhoto(value){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('aetherglass-backdrops',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('images');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        const tx=db.transaction('images',value===undefined?'readonly':'readwrite');
        const images=tx.objectStore('images');
        const op=value===undefined?images.get(storageKey):value===null?images.delete(storageKey):images.put(value,storageKey);
        tx.oncomplete=()=>resolve(op.result);
        tx.onabort=()=>reject(tx.error);
        db.close();
      };
    });
  }
  function display(blob){
    if(current)URL.revokeObjectURL(current);
    current=blob?URL.createObjectURL(blob):'';
    $('meter').style.setProperty('--photo',current?'url("'+current+'")':'none');
    remove.disabled=!current;
  }
  pick.disabled=true;
  storePhoto().then(blob=>{
    if(blob)display(blob);
    else if(opts.panelArt==='photo')note.textContent='Choose an image on this device to finish setting up this backdrop.';
  }).catch(()=>note.textContent='Image storage unavailable. Changes last until reload.').finally(()=>pick.disabled=false);
  pick.onclick=()=>input.click();
  input.onchange=async()=>{
    const file=input.files[0];
    input.value='';
    if(!file)return;
    pick.disabled=remove.disabled=true;
    const url=URL.createObjectURL(file);
    try{
      const image=new Image();
      image.src=url;
      await image.decode();
      const scale=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92));
      if(!blob)throw Error();
      try{
        await storePhoto(blob);
        note.textContent='Saved locally. Choose My image to reuse it.';
      }catch{note.textContent='Image shown for this session only. Local storage unavailable.'}
      display(blob);
      opts.panelArt='photo';
      applySettings(true);
    }catch{note.textContent='Could not read this image. Try a PNG or JPEG.'}
    finally{URL.revokeObjectURL(url);pick.disabled=false;remove.disabled=!current}
  };
  remove.onclick=async()=>{
    pick.disabled=remove.disabled=true;
    try{
      await storePhoto(null);
      display(null);
      if(opts.panelArt==='photo')opts.panelArt='plain';
      applySettings(true);
      note.textContent='Local image removed.';
    }catch{note.textContent='Could not delete the image. Select Original to hide it.'}
    finally{pick.disabled=false;remove.disabled=!current}
  };
}
