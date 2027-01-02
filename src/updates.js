const {setupUpdates,syncUpdates,updateNotice}=(()=>{
// Public metadata only. Never follow an API-provided URL or render release HTML.
const desktopBuild=typeof document!=='undefined' && !!document.querySelector('meta[name="ag-desktop"]');
const installedTag='v1.7.2';
const releasesHome='https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases';
const releasesAPI='https://api.github.com/repos/ToxicRayquaza/Aetherglass-Overlay/releases?per_page=100';
const updatePeriod=6*3600000;
function releaseNumber(tag){
  if(typeof tag!=='string'||!/^v(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})(-beta)?$/.test(tag))return null;
  return [...tag.slice(1).split('-')[0].split('.').map(Number),Number(!tag.endsWith('-beta'))];
}
function newerTag(a,b){
  const x=releaseNumber(a),y=releaseNumber(b);
  if(!x||!y)return false;
  const i=x.findIndex((v,i)=>v!==y[i]);
  return i>=0 && x[i]>y[i];
}
function releaseCandidate(items,track){
  if(!Array.isArray(items))throw Error('Invalid catalog');
  let best=installedTag;
  for(const item of items){
    if(item?.draft!==false || !releaseNumber(item.tag_name))continue;
    if(item.prerelease!==item.tag_name.endsWith('-beta') || (track==='stable' && item.prerelease))continue;
    if(newerTag(item.tag_name,best))best=item.tag_name;
  }
  return best===installedTag?'':best;
}
let candidate='',updateMode='',checking=null,nextCheck=0,skipTag='',laterUntil=0;
function saveDismissal(){
  try{localStorage.setItem(storageKey+'-updates',JSON.stringify({skipTag,laterUntil}))}catch{}
}
let installing=false,done=false,retryAfter=0;
const site='/Aetherglass-Overlay/';
const webKey='ag-pages-version';
async function catalogTags(signal){
  const response=await fetch(site+'version.json',{signal,cache:'no-store',redirect:'error',credentials:'omit'});
  if(!response.ok)throw Error();
  return (await response.json()).filter(tag=>releaseNumber(tag));
}
async function stageVersion(tag){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),30000);
  try{return await cacheVersion(tag,controller.signal)}
  finally{clearTimeout(timer)}
}
async function cacheVersion(tag,signal){
  if(!releaseNumber(tag))throw Error();
  const cache='caches' in window?await caches.open('aetherglass-pages-1').catch(()=>null):null;
  const folder=site+'versions/'+tag+'/';
  for(const path of [site,site+'Records.html',folder+'Aetherglass.html',folder+'Records.html']){
    const reply=await fetch(path,{signal,redirect:'error',credentials:'omit',cache:'no-store'});
    if(!reply.ok||!reply.headers.get('content-type')?.includes('text/html'))throw Error();
    const html=await reply.clone().text();
    if(!html.includes('Aetherglass')|| (path.endsWith('/Aetherglass.html')&&!html.includes("const installedTag='"+tag+"'")))throw Error();
    if(cache)await cache.put(path,reply);
  }
  return !!cache;
}
async function switchVersion(tag,auto=false){
  if(!pagesMode||installing||!$('celebration').hidden||data.current?.active||!releaseNumber(tag))return;
  if(auto&&Date.now()<retryAfter)return;
  installing=true;
  $('installStatus').textContent='Preparing '+tag+'…';
  try{
    await stageVersion(tag);
    if(data.current?.active||!$('celebration').hidden||(auto&&(!opts.autoUpdates||!$('webAuto').checked||panel||candidate!==tag||skipTag===tag||Date.now()<laterUntil))){
      $('installStatus').textContent='Update deferred.';return;
    }
    localStorage.setItem(webKey,tag);
    if(!auto&&newerTag(installedTag,tag))localStorage.removeItem('ag-web-auto');
    location.replace(site+'versions/'+tag+'/Aetherglass.html'+location.search);
  }catch{if(auto)retryAfter=Date.now()+300000;$('installStatus').textContent='Version unavailable. Current version retained.'}
  finally{installing=false}
}
function setupWeb(){
  $('webOptions').hidden=false;
  try{
    localStorage.setItem(webKey,installedTag);
    $('webAuto').checked=localStorage.getItem('ag-web-auto')==='yes';
  }catch{}
  $('webAuto').onchange=()=>{
    localStorage.setItem('ag-web-auto',$('webAuto').checked?'yes':'no');
    if($('webAuto').checked){opts.autoUpdates=true;applySettings(true)}
  };
  $('versions').onclick=async()=>{
    const list=$('versionList');
    list.textContent='Loading…';
    try{
      const tags=await catalogTags();
      list.replaceChildren();
      for(const tag of tags){
        const btn=el('button','copy',tag===installedTag?tag+' · current':'Use '+tag+' outside combat');
        btn.disabled=tag===installedTag;
        btn.onclick=()=>data.current?.active?$('installStatus').textContent='Wait for combat to end.':switchVersion(tag);
        list.append(btn);
      }
    }catch{list.textContent='Version list unavailable.'}
  };
  (async()=>{
    try{
      await navigator.serviceWorker.register(site+'offline.js',{scope:site});
      await navigator.serviceWorker.ready;
      if(await stageVersion(installedTag)){$('webCache').textContent='Offline copy ready';return}
    }catch{}
    $('webCache').textContent='Offline copy unconfirmed. Keep a local backup.';
  })();
}
function setupTransfer(){
  const box=$('transferText'),msg=$('transferStatus');
  const slot=i=>storageKey+'-look-'+i;
  $('exportPrefs').onclick=async()=>{
    try{
      const looks=[0,1,2].map(i=>JSON.parse(localStorage.getItem(slot(i))));
      box.value=JSON.stringify({format:'AG1',settings:opts,looks,sound:$('soundPreset').value,frameWidth:localStorage.getItem(storageKey+'-frameWidth'),height:localStorage.getItem(storageKey+'-height')});
      box.select();
      msg.textContent='Press Ctrl+C to copy. Keep this private.';
      await navigator.clipboard.writeText(box.value);
      msg.textContent='Copied. Paste in the new overlay.';
    }catch{if(!box.value)msg.textContent='Export failed.'}
  };
  $('importPrefs').onclick=()=>{
    const original=opts;
    try{
      if(box.value.length>32000||data.current?.active)throw Error();
      const item=JSON.parse(box.value);
      if(item?.format!=='AG1'||typeof item.settings?.private!=='boolean'||!Array.isArray(item.looks))throw Error();
      function clean(input){
        opts={...defaults};
        for(const key of Object.keys(defaults))if(Object.hasOwn(input,key))setting(key,input[key]);
        if(Object.hasOwn(stats,input.metric))opts.metric=input.metric;
        return opts;
      }
      const next=clean(item.settings);
      const looks=item.looks.slice(0,3).map(x=>x&&typeof x.name==='string'?
        {name:x.name.slice(0,32),values:clean(x.values)}:null);
      opts=original;
      looks.forEach((x,i)=>{if(x)localStorage.setItem(slot(i),JSON.stringify(x))});
      const w=Number(item.frameWidth);
      if(Number.isFinite(w)&&w>=300)localStorage.setItem(storageKey+'-frameWidth',String(Math.round(w)));
      else localStorage.removeItem(storageKey+'-frameWidth');
      if(item.height===null||item.height==='0'||item.height===0)localStorage.removeItem(storageKey+'-height');
      else if(Number(item.height)>=300&&Number(item.height)<=5000)localStorage.setItem(storageKey+'-height',String(Number(item.height)));
      localStorage.setItem(storageKey,JSON.stringify(next));
      if(item.sound!=='custom'&&[...$('soundPreset').options].some(o=>o.value===item.sound))
        localStorage.setItem(storageKey+'-audio-preset',item.sound);
      opts=next;applySettings(true);box.value='';
      msg.textContent='Imported. Reload for sound, slots and dimensions.';
    }catch{opts=original;msg.textContent='Import failed. Check the text, storage and combat state.'}
  };
}
function updateNotice(){
  $('installUpdate').hidden=desktopBuild || !candidate || !pagesMode && location.origin!=='http://127.0.0.1:17362' || done;
  $('installUpdate').disabled=installing || !!checking || !!data.current?.active;
  $('installUpdate').textContent=installing?'Installing…':data.current?.active?'Wait for combat to end':(pagesMode?'Update now · ':'Install ')+candidate;
  $('updateNotice').hidden=!candidate || candidate===skipTag || Date.now()<laterUntil ||
    !!data.current?.active || !!panel || !!pinned || folded || !$('celebration').hidden;
}
async function checkReleases(){
  if(checking||DEMO||installing||done)return;
  const controller=new AbortController();
  checking=controller;
  const timer=setTimeout(()=>controller.abort(),10000);
  $('checkNow').disabled=true;
  $('checkResult').textContent='Checking GitHub…';
  nextCheck=Date.now()+updatePeriod;
  try{
    const response=pagesMode?null:await fetch(releasesAPI,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
    if(!pagesMode&&!response.ok)throw Error();
    const items=pagesMode?(await catalogTags(controller.signal)).map(tag_name=>({tag_name,draft:false,prerelease:tag_name.endsWith('-beta')})):await response.json();
    if(controller.signal.aborted)throw Error();
    candidate=releaseCandidate(items,opts.releaseTrack);
    $('releaseLink').href=releasesHome+(candidate?'/tag/'+candidate:'');
    $('newVersion').textContent='Update · '+candidate;
    $('checkResult').textContent=candidate?'Available · '+candidate:'No newer matching release found.';
    updateNotice();
  }catch{
    if(checking===controller)$('checkResult').textContent='Check unavailable. Try again later or open GitHub.';
  }finally{
    clearTimeout(timer);
    if(checking===controller){checking=null;$('checkNow').disabled=false;updateNotice()}
  }
}
function syncUpdates(){
  const mode=opts.releaseTrack+opts.autoUpdates;
  if(updateMode===mode||done)return;
  updateMode=mode;
  if(pagesMode&&!opts.autoUpdates){
    $('webAuto').checked=false;
    try{localStorage.removeItem('ag-web-auto')}catch{}
  }
  checking?.abort();
  checking=null;
  candidate='';
  $('releaseLink').href=releasesHome;
  $('checkNow').disabled=DEMO;
  $('autoUpdates').disabled=DEMO;
  $('checkResult').textContent=DEMO?'Offline demo · checks disabled.':'Ready to check.';
  nextCheck=Date.now()+5000;
  updateNotice();
}
function setupUpdates(){
  setupTransfer();
  if(pagesMode){
    setupWeb();
    $('installed').nextElementSibling.textContent='Hosted versions come from GitHub Pages. Checks share normal browser headers with GitHub. Combat data and FFLogs credentials stay off GitHub.';
  }
  $('installed').textContent='Aetherglass 1.7.2 · '+installedTag;
  try{
    const state=JSON.parse(localStorage.getItem(storageKey+'-updates'));
    if(releaseNumber(state?.skipTag))skipTag=state.skipTag;
    if(Number.isFinite(state?.laterUntil))laterUntil=state.laterUntil;
  }catch{}
  $('installInfo').textContent=DEMO?'':desktopBuild?'Standalone helper · Exit from the tray and replace the EXE to upgrade. Your saved settings stay on this computer.':pagesMode?'Hosted edition · Check every six hours for prompts, or check manually. Updates reload the meter and clear pull history. Reload Records afterward.':location.origin==='http://127.0.0.1:17362'
    ?'Install downloads the meter and helper from GitHub, backs up current files and keeps settings. Restart the helper and reload both overlays afterward.'
    :'For file overlays, run Update.cmd in your meter folder with Node.js 22+. Confirm the version and reload both overlays. Keep the same URL for saved settings.';
  $('installUpdate').onclick=async()=>{
    if(pagesMode)return switchVersion(candidate);
    if(!candidate||installing||done||checking||data.current?.active||DEMO||location.origin!=='http://127.0.0.1:17362')return;
    const tag=candidate;
    installing=true;
    $('checkNow').disabled=true;
    $('installStatus').textContent='Downloading and verifying '+tag+'…';
    updateNotice();
    try{
      const response=await fetch('/install-update',{method:'POST',credentials:'omit',redirect:'error',
        headers:{'Content-Type':'application/json','X-Aetherglass':'install'},body:JSON.stringify({tag})});
      const result=await response.json();
      if(!response.ok||result.installed!==tag)throw Error();
      done=true;
      candidate='';
      $('checkResult').textContent='Installed '+tag+'. Settings retained.';
      $('installStatus').textContent='Restart the helper and reload both overlays when ready. Backup: '+result.backup;
    }catch{
      $('installStatus').textContent='Installation unconfirmed. Check the installed version and backup before retrying. The GitHub ZIP is available for recovery.';
    }finally{
      installing=false;
      $('checkNow').disabled=done;
      updateNotice();
    }
  };
  $('showUpdate').onclick=()=>{openPanel('settings');selectTab($('updateTab'))};
  $('skipUpdate').onclick=()=>{skipTag=candidate;saveDismissal();updateNotice()};
  $('laterUpdate').onclick=()=>{laterUntil=Date.now()+86400000;saveDismissal();updateNotice()};
  $('restoreNotice').onclick=()=>{skipTag='';laterUntil=0;saveDismissal();$('checkResult').textContent='Notifications restored.'};
  $('checkNow').onclick=checkReleases;
  $('copyRelease').onclick=async()=>{
    const link=$('releaseLink').href;
    try{await navigator.clipboard.writeText(link);$('checkResult').textContent='Link copied.'}
    catch{$('checkResult').textContent=link}
  };
  if(!DEMO)setInterval(()=>{
    if(!data.current?.active && opts.autoUpdates && Date.now()>=nextCheck)checkReleases();
    updateNotice();
    if(pagesMode&&opts.autoUpdates&&$('webAuto').checked&&!$('updateNotice').hidden&&!checking) switchVersion(candidate,true);
  },5000);
}
if(typeof module!=='undefined')module.exports={installedTag,releaseNumber,newerTag,releaseCandidate};

return {setupUpdates,syncUpdates,updateNotice};
})();
